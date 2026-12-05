"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { PLANS, formatIdr, type PlanId } from "@/lib/constants";
import { cn } from "@/lib/utils";

type NeoPayType = "va" | "qris" | "retail";

const CHANNELS: Record<NeoPayType, { code: string; label: string }[]> = {
  va: [
    { code: "BCA", label: "BCA Virtual Account" },
    { code: "MANDIRI", label: "Mandiri Virtual Account" },
  ],
  qris: [{ code: "QRIS", label: "QRIS All Payment" }],
  retail: [{ code: "ALFAMART", label: "Alfamart Outlet" }],
};

type InvoiceState = {
  mitraReference: string;
  sanpayReference: string | null;
  type: NeoPayType;
  method: string;
  amount: number;
  totalAmount: number;
  paymentCode: string | null;
  status: "UNPAID" | "PAID" | "EXPIRED";
};

export function CheckoutClient({ userEmail, userName }: { userEmail: string; userName: string }) {
  const router = useRouter();
  const qp = useSearchParams().get("plan");
  const targetPlan: Exclude<PlanId, "free"> = qp === "pro_max" ? "pro_max" : "pro";
  const plan = PLANS[targetPlan];

  const [payType, setPayType] = useState<NeoPayType>("va");
  const [method, setMethod] = useState("BCA");
  const [invoice, setInvoice] = useState<InvoiceState | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function createNewInvoice(nextType = payType, nextMethod = method) {
    setErr(null);
    setBusy(true);
    const res = await fetch("/api/payments/neopay/create-invoice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetPlan, type: nextType, method: nextMethod }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(data.error ?? "Failed to create NeoPay invoice");
    setInvoice(data.invoice);
  }

  async function refreshStatus() {
    if (!invoice) return;
    setErr(null);
    setBusy(true);
    const res = await fetch(`/api/payments/neopay/status?reference=${encodeURIComponent(invoice.mitraReference)}`);
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(data.error ?? "Status check failed");
    setInvoice(data.invoice);
    if (data.invoice?.status === "PAID") {
      router.refresh();
    }
  }

  return (
    <div className="min-h-dvh bg-app text-fg">
      <header className="flex h-16 items-center justify-between border-b border-line px-4 sm:px-12">
        <div className="flex items-center gap-4">
          <Link
            href="/pricing"
            className="focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-line bg-card px-3.5 text-xs font-medium text-fg hover:bg-control"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Pricing
          </Link>
          <span className="font-display text-[22px] text-fg">Zero AI</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs text-fg">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Secured by NeoPay (SanPay)
        </div>
      </header>

      <main className="mx-auto max-w-[1040px] space-y-7 px-4 py-11">
        <div className="space-y-2">
          <h1 className="font-display text-3xl text-fg sm:text-[34px]">Complete your {plan.name} upgrade</h1>
          <p className="text-sm text-fg-2">
            Pay securely via NeoPay (SanPay) using QRIS, Virtual Account, or Retail outlet. Your plan activates automatically upon payment.
          </p>
        </div>

        {err && (
          <div role="alert" className="rounded-field border border-danger/50 bg-danger/10 px-4 py-3 text-xs text-danger">
            {err}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[480fr_536fr]">
          {/* Left card */}
          <section className="space-y-4 rounded-card border border-line bg-card p-6">
            <p className="text-[11px] font-semibold tracking-wider text-fg-muted">SELECTED PLAN</p>
            <div className="rounded-field border border-line bg-panel p-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-fg">{plan.name} Plan</span>
                <span className="text-base font-semibold text-accent">${plan.priceUsd} / mo</span>
              </div>
              <p className="mt-1 text-xs text-fg-2">
                {formatIdr(plan.priceIdr)} / 30 days · {plan.credits.toLocaleString("en-US")} AI Credits/day · All 6 Gemini models
              </p>
            </div>

            <p className="text-[11px] font-semibold tracking-wider text-fg-muted">PAYMENT METHOD (NEOPAY)</p>
            <div className="grid grid-cols-3 gap-2">
              {([
                ["va", "Virtual Account"],
                ["qris", "QRIS"],
                ["retail", "Retail"],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPayType(key);
                    setMethod(CHANNELS[key][0].code);
                  }}
                  className={cn(
                    "focus-ring h-9 rounded-[10px] border text-xs font-semibold transition",
                    payType === key
                      ? "border-accent bg-[#1B3244] text-fg"
                      : "border-line-control bg-control text-[#E5E5E5] hover:bg-[#3D3D3D]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CHANNELS[payType].map((ch) => (
                <button
                  key={ch.code}
                  type="button"
                  onClick={() => setMethod(ch.code)}
                  className={cn(
                    "focus-ring h-10 rounded-[10px] border px-3 text-xs font-medium transition",
                    method === ch.code
                      ? "border-accent bg-[#1B3244] font-semibold text-fg"
                      : "border-line bg-panel text-fg-2 hover:text-fg",
                  )}
                >
                  {ch.label}
                </button>
              ))}
            </div>

            <div className="space-y-2 border-t border-line pt-3 text-xs">
              <div className="flex justify-between text-fg-2">
                <span>Plan Subtotal</span>
                <span>{formatIdr(plan.priceIdr)}</span>
              </div>
              <div className="flex justify-between text-fg-2">
                <span>Total Payable</span>
                <span className="text-sm font-bold text-fg">{formatIdr(invoice?.totalAmount ?? plan.priceIdr)}</span>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void createNewInvoice()}
              className="w-full"
            >
              {busy ? "Creating Invoice..." : invoice ? "Regenerate Invoice" : "Create NeoPay Invoice"}
            </Button>
          </section>

          {/* Right card */}
          <section className="space-y-4 rounded-card border-[1.5px] border-accent bg-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-semibold text-fg">Payment Instructions</h2>
                <p className="text-xs text-fg-2">
                  {method} (type: {invoice?.type ?? payType})
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold",
                  invoice?.status === "PAID"
                    ? "border-success bg-[#1A2B24] text-success"
                    : "border-warning bg-[#362B16] text-[#FBBF24]",
                )}
              >
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", invoice?.status === "PAID" ? "bg-success" : "bg-warning")}
                />
                {invoice?.status ?? "READY"}
              </span>
            </div>

            <div className="space-y-2.5 rounded-[14px] border border-line bg-code p-5">
              <p className="text-[11px] font-semibold tracking-wider text-fg-muted">
                PAYMENT CODE
              </p>
              {invoice?.paymentCode ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-2xl font-bold text-[#6CB9ED] break-all">{invoice.paymentCode}</span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(invoice.paymentCode!);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line-control bg-card px-3 py-1.5 text-xs font-semibold text-fg hover:bg-control"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy Code"}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-fg-muted">
                  Click &quot;Create NeoPay Invoice&quot; to generate your payment code.
                </p>
              )}
            </div>

            <div className="space-y-2 rounded-field border border-line bg-panel p-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-fg-muted">Mitra Reference</span>
                <span className="font-mono text-fg">{invoice?.mitraReference ?? "-"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-muted">SanPay Reference</span>
                <span className="font-mono text-fg">{invoice?.sanpayReference ?? "-"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-muted">Customer</span>
                <span className="truncate text-fg">
                  {userName} ({userEmail})
                </span>
              </div>
            </div>

            <Button type="button" disabled={!invoice || busy} onClick={() => void refreshStatus()} className="w-full">
              {invoice?.status === "PAID" ? "Payment Confirmed" : "Check Payment Status"}
            </Button>

            <div className="flex items-start gap-2.5 rounded-[10px] border border-success bg-[#1A2B24] p-3 text-xs text-[#A7F3D0]">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-success" />
              <p>
                Auto-activation via NeoPay Webhook: once paid, your account upgrades to {plan.name} (
                {plan.credits.toLocaleString("en-US")} AI Credits/day) immediately.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
