"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button, Input } from "@/components/ui/primitives";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(data.error ?? "Failed to send reset link");
    setSent(true);
  }

  return (
    <AuthShell>
      <div className="w-full max-w-[440px] rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="mb-6 space-y-1.5">
          <h2 className="font-display text-[24px] leading-tight text-fg sm:text-[30px]">Reset password</h2>
          <p className="text-[13px] text-fg-muted">
            Enter your account email and we will send a single-use recovery link.
          </p>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="rounded-field border border-success/40 bg-success/10 px-4 py-3 text-sm text-success">
              If an email-password account matches <span className="font-semibold">{email}</span>, a reset link has been sent. It expires in 30 minutes.
            </div>
            <Link href="/login" className="block text-center text-sm font-medium text-accent hover:underline">
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {err && (
              <div role="alert" className="rounded-field border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger">
                {err}
              </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-[13px] font-medium text-fg">
                Email
              </label>
              <Input
                id="email"
                type="email"
                required
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Sending..." : "Send Reset Link"}
            </Button>
            <p className="text-center text-[13px] text-fg-muted">
              Remembered it?{" "}
              <Link href="/login" className="font-medium text-accent hover:underline">
                Back to Sign In
              </Link>
            </p>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
