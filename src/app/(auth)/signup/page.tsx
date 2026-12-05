"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Button, Input } from "@/components/ui/primitives";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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

  return (
    <AuthShell>
      <div className="w-full max-w-[440px] rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="mb-6 space-y-1.5">
          <h2 className="font-display text-[24px] leading-tight text-fg sm:text-[30px]">Create account</h2>
          <p className="text-[13px] text-fg-muted">Includes 150 daily AI credits, resetting automatically every day.</p>
        </div>

        {banner && (
          <div role="alert" className="mb-4 rounded-field border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
            {banner}
          </div>
        )}

        <OAuthButtons />

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line-elevated" />
          <span className="text-xs text-[#6D6D6D]">OR SIGN UP WITH EMAIL</span>
          <div className="h-px flex-1 bg-line-elevated" />
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5" noValidate>
          <div className="space-y-1">
            <label htmlFor="name" className="block text-[13px] font-medium text-fg">
              Full Name
            </label>
            <Input id="name" placeholder="Lord Rey" value={name} onChange={(e) => setName(e.target.value)} error={!!fieldErr.name} />
            {fieldErr.name && <p className="text-xs text-danger">{fieldErr.name}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor="email" className="block text-[13px] font-medium text-fg">
              Email
            </label>
            <Input
              id="email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!fieldErr.email}
            />
            {fieldErr.email && <p className="text-xs text-danger">{fieldErr.email}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="block text-[13px] font-medium text-fg">
              Password
            </label>
            <Input
              id="password"
              type="password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={!!fieldErr.password}
            />
            {fieldErr.password && <p className="text-xs text-danger">{fieldErr.password}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor="confirmPassword" className="block text-[13px] font-medium text-fg">
              Confirm Password
            </label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={!!fieldErr.confirmPassword}
            />
            {fieldErr.confirmPassword && <p className="text-xs text-danger">{fieldErr.confirmPassword}</p>}
          </div>

          <div>
            <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-fg-2">
              <input
                type="checkbox"
                checked={terms}
                onChange={(e) => setTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-line-control bg-[#1E1E1E] accent-accent"
              />
              <span>I agree to the Terms of Service and Privacy Policy of Zero Production.</span>
            </label>
            {fieldErr.terms && <p className="mt-1 text-xs text-danger">{fieldErr.terms}</p>}
          </div>

          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-5 text-center text-[13px] text-fg-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
