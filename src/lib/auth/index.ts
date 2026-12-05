import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, oauthAccounts, users } from "@/db/auth";
import { ensureAuthSchema } from "@/db/ensure-schema";
import { defaultModelId } from "@/lib/constants";
import { authConfig } from "./config";

declare module "next-auth" {
  interface Session {
    user: { id: string } & DefaultSession["user"];
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.string().optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google,
    GitHub({ issuer: "https://github.com/login/oauth" }),
    Credentials({
      credentials: { email: {}, password: {}, remember: {} },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        await ensureAuthSchema();
        const { email, password } = parsed.data;
        const [user] = await authDb().select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
        if (!user?.passwordHash) return null;
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatarUrl,
          // dibaca oleh jwt callback untuk menentukan masa sesi
          remember: parsed.data.remember === "on" || parsed.data.remember === "true",
        } as { id: string; email: string; name: string | null; image: string | null; remember: boolean };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      if (!account || account.type === "credentials") return true;
      if (!user.email) return false;
      await ensureAuthSchema();
      const db = authDb();
      const email = user.email.toLowerCase();
      const provider = account.provider === "github" ? "github" : "google";
      let [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (!row) {
        [row] = await db
          .insert(users)
          .values({
            email,
            name: user.name ?? null,
            avatarUrl: user.image ?? null,
            provider,
            preferredModel: defaultModelId(),
          })
          .returning();
      }
      await db
        .insert(oauthAccounts)
        .values({
          userId: row.id,
          provider: account.provider,
          providerAccountId: account.providerAccountId,
          accessToken: account.access_token ?? null,
          refreshToken: account.refresh_token ?? null,
          expiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
        })
        .onConflictDoNothing();
      user.id = row.id;
      return true;
    },
  },
});

export async function getUserId(): Promise<string | null> {
  const session = await auth();
  const exp = (session as unknown as { sessExp?: number } | null)?.sessExp;
  if (exp && exp * 1000 < Date.now()) return null;
  return session?.user?.id ?? null;
}
