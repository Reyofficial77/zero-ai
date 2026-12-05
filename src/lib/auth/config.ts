import type { NextAuthConfig } from "next-auth";

const PUBLIC_PREFIXES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/share",
  "/api/auth",
  "/api/payments/neopay/webhook",
];

/** Konfigurasi edge-safe (tanpa DB / bcrypt) untuk Middleware JWT guard. */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  trustHost: true,
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      const t = token as { uid?: string; sessExp?: number };
      if (user?.id) {
        t.uid = user.id;
        const remember = (user as { remember?: boolean }).remember;
        // OAuth selalu persisten; Email/Password tanpa "Keep me signed in" berlaku 1 hari.
        t.sessExp = remember === false ? Math.floor(Date.now() / 1000) + 86400 : undefined;
      }
      return token;
    },
    async session({ session, token }) {
      const t = token as { uid?: string; sessExp?: number };
      if (typeof t.uid === "string") session.user.id = t.uid;
      (session as unknown as { sessExp?: number }).sessExp = t.sessExp;
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isPublic = PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
      const sessExp = (auth as unknown as { sessExp?: number } | null)?.sessExp;
      const expired = typeof sessExp === "number" && sessExp * 1000 < Date.now();
      const loggedIn = !!auth?.user && !expired;
      const isAuthPage = ["/login", "/signup"].includes(pathname);

      if (isAuthPage && loggedIn) return Response.redirect(new URL("/", request.nextUrl));
      if (isPublic) return true;
      if (loggedIn) return true;
      if (pathname.startsWith("/api/")) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      return false;
    },
  },
} satisfies NextAuthConfig;
