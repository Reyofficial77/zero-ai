import { and, eq } from "drizzle-orm";
import { authDb, subscriptionPlans } from "@/db/auth";
import { ensureAuthSchema } from "@/db/ensure-schema";
import { PLAN_ORDER, PLANS, type PlanId } from "@/lib/constants";

export type DbPlan = {
  id: PlanId;
  name: string;
  priceUsd: number;
  priceIdr: number;
  credits: number;
  dailyTokens: number;
  tagline: string;
  advantages: string[];
  limitations: string[];
};

let seeded = false;

/** Seed baris awal tabel subscription_plans secara idempoten bila belum terisi. */
async function ensurePlansSeeded() {
  if (seeded) return;
  await ensureAuthSchema();
  const db = authDb();
  const existing = await db.select({ id: subscriptionPlans.id }).from(subscriptionPlans);
  const have = new Set(existing.map((r) => r.id));
  const missing = PLAN_ORDER.filter((id) => !have.has(id));
  if (missing.length > 0) {
    await db
      .insert(subscriptionPlans)
      .values(
        missing.map((id) => {
          const p = PLANS[id];
          return {
            id: p.id,
            name: p.name,
            priceUsd: p.priceUsd,
            priceIdr: p.priceIdr,
            credits: p.credits,
            dailyTokens: p.dailyTokens,
            tagline: p.tagline,
            isActive: true,
          };
        }),
      )
      .onConflictDoNothing();
  }
  seeded = true;
}

function toDbPlan(row: typeof subscriptionPlans.$inferSelect): DbPlan {
  const meta = PLANS[row.id];
  return {
    id: row.id,
    name: row.name,
    priceUsd: row.priceUsd,
    priceIdr: row.priceIdr,
    credits: row.credits,
    dailyTokens: row.dailyTokens,
    tagline: row.tagline,
    advantages: meta.advantages,
    limitations: meta.limitations,
  };
}

/** Membaca seluruh paket aktif dan harganya langsung dari tabel subscription_plans di Postgres. */
export async function getAllPlansFromDb(): Promise<Record<PlanId, DbPlan>> {
  await ensurePlansSeeded();
  const rows = await authDb()
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.isActive, true));

  const map = { ...PLANS } as Record<PlanId, DbPlan>;
  for (const row of rows) {
    map[row.id] = toDbPlan(row);
  }
  return map;
}

/** Membaca harga paket berbayar (Pro / Pro Max) secara otoritatif dari database untuk mencegah manipulasi harga. */
export async function getPaidPlanFromDb(
  planId: Exclude<PlanId, "free">,
): Promise<DbPlan | null> {
  await ensurePlansSeeded();
  const [row] = await authDb()
    .select()
    .from(subscriptionPlans)
    .where(and(eq(subscriptionPlans.id, planId), eq(subscriptionPlans.isActive, true)))
    .limit(1);

  if (!row || row.priceIdr <= 0) return null;
  return toDbPlan(row);
}
