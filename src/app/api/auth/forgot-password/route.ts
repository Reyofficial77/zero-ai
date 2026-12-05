import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, passwordResetTokens, users } from "@/db/auth";
import { json } from "@/lib/api";
import { sendPasswordResetEmail } from "@/lib/email";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().trim().email("Enter a valid email address") });

export async function POST(req: Request) {
  const rl = await rateLimit(`forgot:${clientIp(req)}`, 5, 3600);
  if (!rl.ok) return json({ error: "Too many attempts. Try again later." }, 429);

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: parsed.error.issues[0].message }, 400);

  const db = authDb();
  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email.toLowerCase())).limit(1);

  if (user?.passwordHash) {
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 30 * 60_000),
    });
    const origin = new URL(req.url).origin;
    try {
      await sendPasswordResetEmail(user.email, `${origin}/reset-password?token=${token}`);
    } catch {
      return json({ error: "We could not send the email. Try again shortly." }, 502);
    }
  }
  // Respons seragam agar email terdaftar tidak bisa ditebak.
  return json({ ok: true });
}
