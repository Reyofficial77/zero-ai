import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/icons";
import { getUserId } from "@/lib/auth";
import { PLAN_ORDER, PLANS, formatIdr } from "@/lib/constants";
import { getAllPlansFromDb } from "@/lib/plans-db";
import { loadUser } from "@/lib/quota";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const uid = await getUserId();
  const [user, plans] = await Promise.all([
    uid ? loadUser(uid) : Promise.resolve(null),
    getAllPlansFromDb().catch(() => PLANS),
  ]);
  const activePlan = user?.plan ?? "free";
  const current = plans[activePlan];

  return (
    <div className="min-h-dvh bg-app text-fg">
      <header className="flex h-16 items-center justify-between border-b border-line px-4 sm:px-12">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-line bg-card px-3.5 text-xs font-medium text-fg hover:bg-control"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Chat
          </Link>
          <span className="font-display text-[22px] text-fg">Zero AI</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs text-fg">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Current: {current.name} · {current.credits.toLocaleString("en-US")} Credits / day
        </div>
      </header>

      <main className="mx-auto max-w-[1180px] space-y-8 px-4 py-11">
        <div className="space-y-3 text-center">
          <span className="inline-block rounded-full border border-line bg-panel px-3 py-1 text-[11px] font-semibold tracking-wider text-fg-2">
            PRICING &amp; DAILY AI CREDITS
          </span>
          <h1 className="font-display text-[32px] leading-tight text-fg sm:text-[42px]">
            Choose the plan that fits your workflow.
          </h1>
          <p className="text-sm text-fg-2 sm:text-base">
            Every plan includes daily AI credits that reset automatically each day. Prices shown in USD.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PLAN_ORDER.map((id) => {
            const p = plans[id];
            const isCurrent = activePlan === id;
            const isPro = id === "pro";

            return (
              <section
                key={id}
                className={cn(
                  "flex flex-col justify-between rounded-card border bg-card p-6",
                  isPro ? "border-accent" : "border-line",
                )}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BrandLogo className="h-4 w-4 text-fg-2" />
                      <h2 className="font-display text-2xl text-fg">{p.name}</h2>
                    </div>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        isPro
                          ? "border-accent bg-[#1B3244] text-[#6CB9ED]"
                          : "border-line bg-panel text-fg-2",
                      )}
                    >
                      {isCurrent ? "Current Plan" : isPro ? "Recommended" : "Max Power"}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-bold text-fg">${p.priceUsd}</span>
                      <span className="text-sm text-fg-muted">/ month</span>
                    </div>
                    <p className="mt-1 text-xs text-fg-muted">
                      {id === "free" ? "Rp0 / bulan · Free forever" : `~${formatIdr(p.priceIdr)} / bulan`}
                    </p>
                  </div>

                  <div className="flex items-center justify-between rounded-[10px] border border-line bg-panel px-3 py-2 text-xs">
                    <span className="font-semibold text-accent">
                      {p.credits.toLocaleString("en-US")} AI Credits / day
                    </span>
                    <span className="text-fg-muted">Resets daily</span>
                  </div>

                  {isCurrent ? (
                    <span className="flex h-11 w-full items-center justify-center rounded-field border border-line-control bg-control text-sm font-semibold text-fg-2">
                      Current Plan
                    </span>
                  ) : id === "free" ? (
                    <span className="flex h-11 w-full items-center justify-center rounded-field border border-line bg-panel text-sm text-fg-muted">
                      Default Tier
                    </span>
                  ) : (
                    <Link
                      href={`/pricing/checkout?plan=${id}`}
                      className={cn(
                        "focus-ring flex h-11 w-full items-center justify-center rounded-field text-sm font-semibold transition",
                        isPro
                          ? "bg-accent text-fg hover:bg-accent-hover"
                          : "border border-line-control bg-control text-fg hover:bg-[#3D3D3D]",
                      )}
                    >
                      Upgrade to {p.name}
                    </Link>
                  )}

                  <div className="space-y-3 border-t border-line pt-4">
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold tracking-wider text-success">ADVANTAGES</p>
                      <ul className="space-y-1.5 text-xs text-fg-2">
                        {p.advantages.map((a) => (
                          <li key={a} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                            <span>{a}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] font-semibold tracking-wider text-danger">LIMITATIONS</p>
                      <ul className="space-y-1.5 text-xs text-fg-muted">
                        {p.limitations.map((l) => (
                          <li key={l} className="flex items-start gap-2">
                            <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
                            <span>{l}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <p className="text-center text-xs text-fg-placeholder">
          USD conversion based on Rp15.000/USD ($0 / $7 / $20). Checkout powered by NeoPay (QRIS &amp; Virtual Account). Credits reset at 00:00 UTC.
        </p>
      </main>
    </div>
  );
}
