"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import type { ShellUser, SidebarThread } from "@/components/layout/sidebar";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { Button, Input } from "@/components/ui/primitives";
import { MODELS, PLANS, canUseModel } from "@/lib/constants";
import type { QuotaView } from "@/lib/quota";

export function SettingsClient({
  user,
  quota,
  threads,
}: {
  user: ShellUser;
  quota: QuotaView;
  threads: SidebarThread[];
}) {
  const [name, setName] = useState(user.name ?? "");
  const [preferredModel, setPreferredModel] = useState(user.preferredModel);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSaved(false);
    setBusy(true);
    const res = await fetch("/api/user/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, preferredModel }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(data.error ?? "Failed to update settings");
    setSaved(true);
  }

  return (
    <WorkspaceShell user={user} quota={quota} initialThreads={threads} title="Settings & Account">
      <div className="mx-auto w-full max-w-[640px] space-y-6 px-4 py-10">
        <div className="space-y-1">
          <h1 className="font-display text-3xl text-fg">Account &amp; Preferences</h1>
          <p className="text-sm text-fg-2">Manage your display name, default Gemini model, and active subscription.</p>
        </div>

        <form onSubmit={onSave} className="space-y-4 rounded-card border border-line bg-card p-6">
          {err && <p className="text-xs text-danger">{err}</p>}
          {saved && <p className="text-xs text-success">Preferences saved.</p>}

          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-xs font-medium text-fg-2">
              Display Name
            </label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="model" className="block text-xs font-medium text-fg-2">
              Default AI Model
            </label>
            <select
              id="model"
              value={preferredModel}
              onChange={(e) => setPreferredModel(e.target.value)}
              className="h-11 w-full rounded-field border border-line bg-[#1E1E1E] px-3 text-sm text-fg focus:border-accent focus:outline-none"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id} disabled={!canUseModel(quota.plan, m.id)}>
                  {m.name} ({m.effort}){!canUseModel(quota.plan, m.id) ? " - Pro Only" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between rounded-field border border-line bg-panel px-4 py-3 text-xs">
            <div>
              <p className="font-semibold text-fg">Current Plan: {PLANS[quota.plan].name}</p>
              <p className="text-fg-2">
                {quota.creditsLeft.toLocaleString("en-US")} / {quota.creditLimit.toLocaleString("en-US")} AI Credits remaining today
              </p>
            </div>
            <Link href="/pricing" className="font-semibold text-accent hover:underline">
              {quota.plan === "free" ? "Upgrade Plan" : "View Plans"}
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save Preferences"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => signOut({ callbackUrl: "/login" })}>
              Sign Out
            </Button>
          </div>
        </form>
      </div>
    </WorkspaceShell>
  );
}
