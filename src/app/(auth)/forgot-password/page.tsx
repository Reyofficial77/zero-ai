"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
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
    <AuthShell
      variant="recovery"
      mobileTitle="Reset password"
      mobileSubtitle="Enter your email for a recovery link"
    >
      <div className="w-full max-w-[440px] rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="mb-6 hidden space-y-1.5 lg:block">
          <h2 className="font-display text-[30px] leading-tight text-fg">Reset password</h2>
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
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                />
              </div>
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
