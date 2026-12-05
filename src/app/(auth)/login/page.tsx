"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AuthShell } from "@/components/auth/auth-shell";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Button, Input } from "@/components/ui/primitives";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const oauthError = params.get("error");
  const registered = params.get("registered") === "1";
  const resetDone = params.get("reset") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(
    oauthError ? "Social sign-in did not complete. Please retry." : null,
  );
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!email.includes("@")) errs.email = "Enter a valid email address";
    if (!password) errs.password = "Enter your password";
    setFieldErr(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    setBanner(null);
    const res = await signIn("credentials", {
      email,
      password,
      remember: remember ? "on" : "false",
      redirect: false,
    });
    setBusy(false);

    if (res?.error) {
      setBanner("Incorrect email or password.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <AuthShell>
      <div className="w-full max-w-[440px] rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="mb-6 space-y-1.5">
          <h2 className="font-display text-[24px] leading-tight text-fg sm:text-[30px]">Welcome back</h2>
          <p className="text-[13px] text-fg-muted">Sign in to continue your conversations and daily AI credits.</p>
        </div>

        {registered && (
          <div className="mb-4 rounded-field border border-success/40 bg-success/10 px-3 py-2 text-xs text-success">
            Account created. Sign in with your email and password.
          </div>
        )}
        {resetDone && (
          <div className="mb-4 rounded-field border border-success/40 bg-success/10 px-3 py-2 text-xs text-success">
            Password updated. Sign in with your new password.
          </div>
        )}
        {banner && (
          <div role="alert" className="mb-4 rounded-field border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
            {banner}
          </div>
        )}

        <OAuthButtons />

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line-elevated" />
          <span className="text-xs text-[#6D6D6D]">OR CONTINUE WITH EMAIL</span>
          <div className="h-px flex-1 bg-line-elevated" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-[13px] font-medium text-fg">
              Email
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!fieldErr.email}
            />
            {fieldErr.email && <p className="text-xs text-danger">{fieldErr.email}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-[13px] font-medium text-fg">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs font-medium text-accent hover:underline">
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={!!fieldErr.password}
            />
            {fieldErr.password && <p className="text-xs text-danger">{fieldErr.password}</p>}
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-fg-2">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-line-control bg-[#1E1E1E] accent-accent"
            />
            <span>Keep me signed in</span>
          </label>

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 text-center text-[13px] text-fg-muted">
          New to Zero AI?{" "}
          <Link href="/signup" className="font-medium text-accent hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
