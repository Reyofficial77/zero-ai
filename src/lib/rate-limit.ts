import { eq, sql } from "drizzle-orm";
import { authDb, rateLimits } from "@/db/auth";
import { ensureAuthSchema } from "@/db/ensure-schema";

/** Sliding-window (fixed bucket) limiter berbasis tabel `rate_limits` di DB Akun. */
export async function rateLimit(key: string, limit: number, windowSec: number) {
  await ensureAuthSchema();
  const db = authDb();
  const now = new Date();
  const [row] = await db.select().from(rateLimits).where(eq(rateLimits.key, key)).limit(1);

  if (!row || now.getTime() - row.windowStart.getTime() > windowSec * 1000) {
    await db
      .insert(rateLimits)
      .values({ key, count: 1, windowStart: now })
      .onConflictDoUpdate({ target: rateLimits.key, set: { count: 1, windowStart: now } });
    return { ok: true, remaining: limit - 1 };
  }
  if (row.count >= limit) return { ok: false, remaining: 0 };
  await db.update(rateLimits).set({ count: sql`${rateLimits.count} + 1` }).where(eq(rateLimits.key, key));
  return { ok: true, remaining: limit - row.count - 1 };
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
