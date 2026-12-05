import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, passwordResetTokens, sessions, users } from "@/db/auth";
import { json } from "@/lib/api";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z
  .object({
    token: z.string().min(10).max(200),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirmPassword: z.string(),
  })
  .strict()
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

export async function POST(req: Request) {
  const rl = await rateLimit(`reset:${clientIp(req)}`, 10, 3600);
  if (!rl.ok) return json({ error: "Too many attempts. Try again later." }, 429);

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return json({ error: "Validation failed", fields }, 400);
  }
  const db = authDb();
  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const [row] = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.tokenHash, tokenHash)).limit(1);

  if (!row || row.usedAt || row.expiresAt < new Date()) {
    return json({ error: "This reset link is invalid or has expired. Request a new one." }, 400);
  }
  await db.update(users).set({ passwordHash: await bcrypt.hash(parsed.data.password, 12), updatedAt: new Date() }).where(eq(users.id, row.userId));
  await db.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, row.id));
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, row.userId));
  return json({ ok: true });
}
