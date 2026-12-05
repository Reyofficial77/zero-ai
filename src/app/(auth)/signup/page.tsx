"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Button, Input } from "@/components/ui/primitives";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [terms, setTerms] = useState(false);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setBusy(true);
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, confirmPassword, terms }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      if (data.fields) setFieldErr(data.fields);
      else setBanner(data.error ?? "Sign up failed");
      return;
    }
    router.push("/login?registered=1");
  }

  const switchFooter = (
    <>
      Already have an account?{" "}
      <Link href="/login" className="font-medium text-accent hover:underline">
        Sign in
      </Link>
    </>
  );

  return (
    <AuthShell
      variant="signup"
      mobileTitle="Create an account"
      mobileSubtitle="Start free · 150 AI Credits reset daily"
      mobileFooter={switchFooter}
    >
      <div className="w-full max-w-[440px] rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="mb-5 hidden space-y-1 lg:block">
          <h2 className="font-display text-[30px] leading-tight text-fg">Create an account</h2>
          <p className="text-[13px] text-fg-muted">Get started with Zero AI for free</p>
        </div>

        {banner && (
          <div role="alert" className="mb-4 rounded-field border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
            {banner}
          </div>
        )}

        <OAuthButtons />

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line-elevated" />
          <span className="text-xs text-[#6D6D6D]">or sign up with email</span>
          <div className="h-px flex-1 bg-line-elevated" />
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
          <div className="space-y-1">
            <label htmlFor="name" className="block text-[13px] font-medium text-fg">
              Full name
            </label>
            <div className="relative">
              <User
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              />
              <Input
                id="name"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={!!fieldErr.name}
                className="pl-10"
              />
            </div>
            {fieldErr.name && <p className="text-xs text-danger">{fieldErr.name}</p>}
          </div>

          <div className="space-y-1">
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
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={!!fieldErr.email}
                className="pl-10"
              />
            </div>
            {fieldErr.email && <p className="text-xs text-danger">{fieldErr.email}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="block text-[13px] font-medium text-fg">
              Password
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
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

          <div className="space-y-1">
            <label htmlFor="confirmPassword" className="block text-[13px] font-medium text-fg">
              Confirm password
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              />
              <Input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={!!fieldErr.confirmPassword}
                className="pl-10 pr-10"
              />
              <button
                type="button"
                aria-label="Toggle confirm password visibility"
                onClick={() => setShowConfirm((v) => !v)}
                className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-fg-muted hover:text-fg"
              >
                {showConfirm ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>
            {fieldErr.confirmPassword && <p className="text-xs text-danger">{fieldErr.confirmPassword}</p>}
          </div>

          <div>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs leading-relaxed text-fg-2">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                className="h-4 w-4 rounded border-line-control bg-[#1E1E1E] accent-accent"
              />
              <span>I agree to the Terms of Service and Privacy Policy</span>
            </label>
            {fieldErr.terms && <p className="mt-1 text-xs text-danger">{fieldErr.terms}</p>}
          </div>

          <Button type="submit" className="w-full" disabled={busy}>
            <span>{busy ? "Creating account..." : "Create Account"}</span>
            {!busy && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>

        <p className="mt-5 hidden text-center text-[13px] text-fg-muted lg:block">{switchFooter}</p>
      </div>
    </AuthShell>
  );
}
