"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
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
  const [showPassword, setShowPassword] = useState(false);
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

  const switchFooter = (
    <>
      Don&apos;t have an account?{" "}
      <Link href="/signup" className="font-medium text-accent hover:underline">
        Sign up
      </Link>
    </>
  );

  return (
    <AuthShell
      variant="login"
      mobileTitle="Welcome back"
      mobileSubtitle="Sign in to continue to Zero AI"
      mobileFooter={switchFooter}
    >
      <div className="w-full max-w-[440px] rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="mb-5 hidden space-y-1 lg:block">
          <h2 className="font-display text-[30px] leading-tight text-fg">Welcome back</h2>
          <p className="text-[13px] text-fg-muted">Sign in to continue to your Zero AI workspace</p>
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
          <span className="text-xs text-[#6D6D6D]">or continue with email</span>
          <div className="h-px flex-1 bg-line-elevated" />
        </div>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-[13px] font-medium text-fg">
              Email address
            </label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={!!fieldErr.email}
                className="pl-10"
              />
            </div>
            {fieldErr.email && <p className="text-xs text-danger">{fieldErr.email}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="block text-[13px] font-medium text-fg">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs font-medium text-accent hover:underline">
                <span className="sm:hidden">Forgot?</span>
                <span className="hidden sm:inline">Forgot password?</span>
              </Link>
            </div>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={!!fieldErr.password}
                className="pl-10 pr-10"
              />
              <button
                type="button"
                aria-label="Toggle password visibility"
                onClick={() => setShowPassword((v) => !v)}
                className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-fg-muted hover:text-fg"
              >
                {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>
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
            <span>{busy ? "Signing in..." : "Sign In"}</span>
            {!busy && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>

        <p className="mt-5 hidden text-center text-[13px] text-fg-muted lg:block">{switchFooter}</p>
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
