"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Lock } from "lucide-react";
import { MODELS, canUseModel, getModel, type PlanId } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function ModelPicker({
  plan,
  value,
  disabled,
  onChange,
}: {
  plan: PlanId;
  value: string;
  disabled?: boolean;
  onChange: (modelId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = getModel(value);
  const isFree = plan === "free";

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open]);

  const list = (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-2.5 pb-1.5 text-xs">
        <span className="font-semibold text-fg-2">Select Model</span>
        <span className="text-[11px] text-fg-muted">
          {isFree ? "Free · 3 of 6" : "Pro · All 6 Unlocked"}
        </span>
      </div>

      {MODELS.map((m) => {
        const unlocked = canUseModel(plan, m.id);
        const active = current.id === m.id;
        return (
          <button
            key={m.id}
            type="button"
            disabled={!unlocked}
            onClick={() => {
              onChange(m.id);
              setOpen(false);
            }}
            className={cn(
              "focus-ring flex w-full items-center justify-between rounded-field border px-3 py-2 text-left transition",
              active
                ? "border-accent bg-[#1B3244] text-fg"
                : unlocked
                  ? "border-transparent text-[#E5E5E5] hover:bg-[#323232]"
                  : "cursor-not-allowed border-transparent text-[#7A7A7A]",
            )}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-semibold">{m.name}</span>
                <span className="rounded border border-line bg-panel px-1.5 py-0.5 text-[10px] text-fg-2">
                  {m.effort}
                </span>
                {m.badge && (
                  <span className="rounded bg-[#1B3244] px-1.5 py-0.5 text-[10px] font-semibold text-[#6CB9ED]">
                    {m.badge}
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-fg-muted">{m.description}</p>
            </div>

            {active ? (
              <Check className="h-4 w-4 shrink-0 text-accent" />
            ) : !unlocked ? (
              <span className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-panel px-2 py-0.5 text-[10px] font-semibold text-fg-2">
                <Lock className="h-3 w-3" /> Pro
              </span>
            ) : null}
          </button>
        );
      })}

      <div className="mt-2 border-t border-line pt-2">
        {isFree ? (
          <Link
            href="/pricing"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between rounded-lg bg-[#1B3244] px-3 py-2 text-xs font-medium text-[#6CB9ED] hover:bg-accent hover:text-fg"
          >
            <span>Unlock Carbon, Argon &amp; Neon</span>
            <span className="inline-flex items-center gap-1 font-semibold">
              Upgrade <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ) : (
          <p className="px-2 py-1 text-center text-[11px] text-fg-muted">
            Pro (1,000 cr/day) · Pro Max (2,500 cr/day)
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-control px-3 text-xs font-medium text-fg transition hover:border-line-control disabled:opacity-45"
      >
        <span>{current.name}</span>
        <span className="text-fg-2">{current.effort}</span>
        <ChevronDown className="h-3.5 w-3.5 text-fg-2" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30 bg-dimmed/70 sm:bg-transparent" onClick={() => setOpen(false)} />
          {/* Desktop Dropdown */}
          <div className="absolute bottom-12 left-0 z-40 hidden w-[340px] rounded-card border border-line-elevated bg-elevated p-3 shadow-float sm:block">
            {list}
          </div>
          {/* Mobile Bottom Sheet */}
          <div className="fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] border-t border-line-elevated bg-elevated p-4 pb-6 shadow-float sm:hidden">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-control" />
            {list}
          </div>
        </>
      )}
    </div>
  );
}
