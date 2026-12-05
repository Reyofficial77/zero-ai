"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button, Input } from "@/components/ui/primitives";

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password, confirmPassword }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      const msg = data.fields ? Object.values<string>(data.fields)[0] : data.error;
      return setErr(msg ?? "Could not reset password");
    }
    router.push("/login?reset=1");
  }

  return (
    <AuthShell
      variant="recovery"
      mobileTitle="Set new password"
      mobileSubtitle="Choose a password with at least 8 characters"
    >
      <div className="w-full max-w-[440px] rounded-card border border-line bg-card p-6 sm:p-8">
        <div className="mb-6 hidden space-y-1.5 lg:block">
          <h2 className="font-display text-[30px] leading-tight text-fg">Set new password</h2>
          <p className="text-[13px] text-fg-muted">Choose a new password with at least 8 characters.</p>
        </div>
        {!token ? (
          <div className="space-y-4">
            <p className="text-sm text-danger">Missing reset token. Request a new password reset link.</p>
            <Link href="/forgot-password" className="text-sm font-medium text-accent hover:underline">
              Request new link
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
              <label htmlFor="password" className="block text-[13px] font-medium text-fg">
                New password
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
                />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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
            </div>
            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="block text-[13px] font-medium text-fg">
                Confirm new password
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
                />
                <Input
                  id="confirmPassword"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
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
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Updating..." : "Update Password"}
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
