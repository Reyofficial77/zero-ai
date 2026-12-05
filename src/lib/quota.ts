import { eq } from "drizzle-orm";
import { authDb, users } from "@/db/auth";
import { PLANS, type PlanId } from "@/lib/constants";
import { nextUtcMidnight } from "@/lib/utils";

export type UserRow = typeof users.$inferSelect;

export type QuotaView = {
  plan: PlanId;
  creditLimit: number;
  creditsLeft: number;
  tokenLimit: number;
  tokensUsed: number;
  resetAt: string;
  exhausted: boolean;
};

/** Memuat user, menurunkan paket kedaluwarsa, dan me-reset kuota harian bila sudah lewat 00:00 UTC. */
export async function loadUser(userId: string): Promise<UserRow | null> {
  const db = authDb();
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!row) return null;

  const now = new Date();
  const patch: Partial<typeof users.$inferInsert> = {};
  let next = row;

  if (row.plan !== "free" && row.planExpiresAt && row.planExpiresAt < now) {
    patch.plan = "free";
    patch.planExpiresAt = null;
  }
  if (row.quotaResetAt <= now) {
    patch.dailyTokensUsed = 0;
    patch.quotaResetAt = nextUtcMidnight(now);
  }
  if (Object.keys(patch).length > 0) {
    patch.updatedAt = now;
    [next] = await db.update(users).set(patch).where(eq(users.id, userId)).returning();
  }
  return next;
}

export function quotaOf(user: UserRow): QuotaView {
  const plan = PLANS[user.plan];
  const left = Math.max(0, plan.dailyTokens - user.dailyTokensUsed);
  const creditsLeft = Math.floor((left / plan.dailyTokens) * plan.credits);
  return {
    plan: user.plan,
    creditLimit: plan.credits,
    creditsLeft,
    tokenLimit: plan.dailyTokens,
    tokensUsed: user.dailyTokensUsed,
    resetAt: user.quotaResetAt.toISOString(),
    exhausted: left <= 0,
  };
}

export async function addTokenUsage(userId: string, tokens: number) {
  if (tokens <= 0) return;
  const db = authDb();
  const [row] = await db.select({ used: users.dailyTokensUsed }).from(users).where(eq(users.id, userId)).limit(1);
  if (!row) return;
  await db
    .update(users)
    .set({ dailyTokensUsed: row.used + tokens, updatedAt: new Date() })
    .where(eq(users.id, userId));
}
