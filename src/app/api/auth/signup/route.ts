import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, users } from "@/db/auth";
import { json } from "@/lib/api";
import { defaultModelId } from "@/lib/constants";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { nextUtcMidnight } from "@/lib/utils";

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    terms: z.literal(true, { errorMap: () => ({ message: "Accept the Terms and Privacy Policy to continue" }) }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export async function POST(req: Request) {
  const rl = await rateLimit(`signup:${clientIp(req)}`, 10, 3600);
  if (!rl.ok) return json({ error: "Too many attempts. Try again later." }, 429);

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    return json({ error: "Validation failed", fields }, 400);
  }
  const { name, email, password } = parsed.data;
  const db = authDb();
  const lower = email.toLowerCase();
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, lower)).limit(1);
  if (exists) return json({ error: "Validation failed", fields: { email: "This email is already registered" } }, 409);

  await db.insert(users).values({
    email: lower,
    name,
    provider: "email",
    passwordHash: await bcrypt.hash(password, 12),
    preferredModel: defaultModelId(),
    quotaResetAt: nextUtcMidnight(),
  });
  return json({ ok: true }, 201);
}
