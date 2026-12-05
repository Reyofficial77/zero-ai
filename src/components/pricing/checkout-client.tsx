"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Clock, Copy, Landmark, QrCode, ShieldCheck } from "lucide-react";
import { Button, Input } from "@/components/ui/primitives";
import { NEOPAY_ADMIN_FEES, formatIdr } from "@/lib/constants";
import { cn } from "@/lib/utils";

type NeoPayType = "qris" | "va";
type NeoPayMethod = "QRIS" | "BCA" | "MANDIRI";

const VA_CHANNELS: { code: Exclude<NeoPayMethod, "QRIS">; label: string }[] = [
  { code: "BCA", label: "BCA Virtual Account" },
  { code: "MANDIRI", label: "Mandiri Virtual Account" },
];

export type CheckoutPlanView = {
  id: "pro" | "pro_max";
  name: string;
  priceUsd: number;
  priceIdr: number;
  credits: number;
};

export type InvoiceState = {
  customerName: string;
  mitraReference: string;
  sanpayReference: string | null;
  type: NeoPayType;
  method: string;
  amount: number;
  totalAmount: number;
  paymentCode: string | null;
  status: "UNPAID" | "PAID" | "EXPIRED";
  expiresAt: string;
};

function isImageSource(value: string): boolean {
  return /^https?:\/\//i.test(value) || /^data:image\//i.test(value);
}

function calcRemainingSec(expiresAt: string | undefined): number {
  if (!expiresAt) return 0;
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

function formatCountdown(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CheckoutClient({
  plan,
  userEmail,
  defaultCustomerName,
  initialInvoice = null,
}: {
  plan: CheckoutPlanView;
  userEmail: string;
  defaultCustomerName: string;
  initialInvoice?: InvoiceState | null;
}) {
  const router = useRouter();

  const [customerName, setCustomerName] = useState(
    initialInvoice?.customerName || defaultCustomerName,
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [payType, setPayType] = useState<NeoPayType>(initialInvoice?.type ?? "va");
  const [vaBank, setVaBank] = useState<Exclude<NeoPayMethod, "QRIS">>(
    initialInvoice?.type === "va" && initialInvoice.method === "MANDIRI" ? "MANDIRI" : "BCA",
  );
  const [invoice, setInvoice] = useState<InvoiceState | null>(initialInvoice);
  const [remainingSec, setRemainingSec] = useState<number>(() =>
    initialInvoice?.status === "UNPAID" ? calcRemainingSec(initialInvoice.expiresAt) : 0,
  );
  const [busy, setBusy] = useState(false);
  const [checkCooldownSec, setCheckCooldownSec] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Ref guard sinkron untuk mencegah request ganda akibat double-click atau Enter+Click.
  const creatingRef = useRef(false);
  const checkingRef = useRef(false);

  const selectedMethod: NeoPayMethod = payType === "qris" ? "QRIS" : vaBank;

  useEffect(() => {
    if (!invoice || invoice.status !== "UNPAID") {
      setRemainingSec(0);
      return;
    }

    const sync = () => {
      const left = calcRemainingSec(invoice.expiresAt);
      setRemainingSec(left);
      if (left <= 0) {
        setInvoice((cur) => (cur && cur.status === "UNPAID" ? { ...cur, status: "EXPIRED" } : cur));
        setStatusNote("Waktu pembayaran 25 menit telah habis. Silakan buat invoice baru.");
      }
    };

    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, [invoice]);

  useEffect(() => {
    if (checkCooldownSec <= 0) return;
    const timer = window.setTimeout(() => setCheckCooldownSec((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [checkCooldownSec]);

  function selectPayType(nextType: NeoPayType) {
    setPayType(nextType);
    setErr(null);
  }

  async function handleCreateInvoice(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (creatingRef.current || busy) return;

    setErr(null);
    setStatusNote(null);

    if (
      invoice &&
      invoice.status === "UNPAID" &&
      remainingSec > 0 &&
      invoice.type === payType &&
      invoice.method === selectedMethod
    ) {
      setStatusNote(
        `Invoice masih aktif selama ${formatCountdown(remainingSec)}. Gunakan kode pembayaran yang tampil di sebelah kanan.`,
      );
      return;
    }

    const trimmedName = customerName.trim();
    if (trimmedName.length < 2) {
      setNameError("Nama lengkap wajib diisi minimal 2 karakter.");
      return;
    }
    if (trimmedName.length > 100) {
      setNameError("Nama lengkap maksimal 100 karakter.");
      return;
    }

    setNameError(null);
    creatingRef.current = true;
    setBusy(true);

    try {
      const res = await fetch("/api/payments/neopay/create-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetPlan: plan.id,
          customerName: trimmedName,
          type: payType,
          method: selectedMethod,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error ?? "Failed to create NeoPay invoice");
        return;
      }
      setInvoice(data.invoice);
      setRemainingSec(calcRemainingSec(data.invoice?.expiresAt));
      setStatusNote(
        data.reused
          ? "Menggunakan invoice aktif yang belum kedaluwarsa untuk menghindari transaksi ganda."
          : "Invoice NeoPay berhasil dibuat. Selesaikan pembayaran dalam 25 menit.",
      );
    } catch {
      setErr("Network error while creating NeoPay invoice.");
    } finally {
      creatingRef.current = false;
      setBusy(false);
    }
  }

  async function refreshStatus() {
    if (!invoice || checkingRef.current || busy || checkCooldownSec > 0) return;
    setErr(null);
    checkingRef.current = true;
    setBusy(true);
    setCheckCooldownSec(5);

    try {
      const res = await fetch(
        `/api/payments/neopay/status?reference=${encodeURIComponent(invoice.mitraReference)}`,
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error ?? "Status check failed");
        return;
      }
      setInvoice(data.invoice);
      if (data.invoice?.status === "PAID") {
        setStatusNote(`Pembayaran terkonfirmasi! Paket ${plan.name} Anda telah aktif.`);
        router.refresh();
      } else if (data.invoice?.status === "EXPIRED") {
        setStatusNote("Waktu pembayaran 25 menit telah habis. Silakan buat invoice baru.");
      } else {
        setStatusNote("Status masih UNPAID. Selesaikan pembayaran sebelum batas 25 menit lalu cek kembali.");
      }
    } catch {
      setErr("Network error while checking payment status.");
    } finally {
      checkingRef.current = false;
      setBusy(false);
    }
  }

  const previewFee = NEOPAY_ADMIN_FEES[payType];
  const isMatchingActiveInvoice = Boolean(
    invoice && invoice.type === payType && invoice.method === selectedMethod,
  );
  const displayAdminFee =
    isMatchingActiveInvoice && invoice
      ? Math.max(0, invoice.totalAmount - invoice.amount)
      : previewFee;
  const displayTotal =
    isMatchingActiveInvoice && invoice ? invoice.totalAmount : plan.priceIdr + previewFee;

  const hasActiveUnpaid = Boolean(invoice && invoice.status === "UNPAID" && remainingSec > 0);
  const hasActiveSameMethod = Boolean(
    hasActiveUnpaid && invoice?.type === payType && invoice?.method === selectedMethod,
  );
  const isExpired = invoice?.status === "EXPIRED";

  const submitLabel = busy
    ? "Creating Invoice..."
    : hasActiveSameMethod
      ? `Invoice Aktif (${formatCountdown(remainingSec)})`
      : hasActiveUnpaid
        ? "Ganti Metode & Buat Invoice Baru"
        : isExpired
          ? "Buat Invoice Baru"
          : payType === "qris"
            ? "Generate QRIS Invoice"
            : "Generate Payment Invoice";

  return (
    <div className="min-h-dvh bg-app text-fg">
      <header className="flex h-16 items-center justify-between gap-3 border-b border-line px-4 sm:px-12">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/pricing"
            className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-line bg-card px-3.5 text-xs font-medium text-fg hover:bg-control"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Pricing
          </Link>
          <span className="font-display text-[22px] text-fg">Zero AI</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-elevated px-3 py-1.5 text-xs text-fg">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          <span className="hidden sm:inline">Secured by</span> NeoPay API
        </div>
      </header>

      <main className="mx-auto max-w-[1060px] space-y-7 px-4 py-8 sm:py-11">
        <div className="space-y-2">
          <h1 className="font-display text-3xl text-fg sm:text-[34px]">
            Complete your {plan.name} upgrade
          </h1>
          <p className="text-sm text-fg-2">
            Pay securely via NeoPay using QRIS or Virtual Account within 25 minutes. Prices are verified directly from our database to prevent tampering.
          </p>
        </div>

        {err && (
          <div
            role="alert"
            className="rounded-field border border-danger/50 bg-danger/10 px-4 py-3 text-xs text-danger"
          >
            {err}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[496fr_540fr]">
          {/* Left card: Form Nama Lengkap + Metode Pembayaran QRIS / VA */}
          <form
            onSubmit={handleCreateInvoice}
            noValidate
            className="space-y-4 rounded-card border border-line bg-card p-5 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wider text-fg-2">SELECTED PLAN</p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success/60 bg-[#1A2B24] px-2.5 py-1 text-[11px] font-semibold text-[#A7F3D0]">
                <ShieldCheck className="h-3.5 w-3.5 text-success" />
                DB Verified Price
              </span>
            </div>

            <div className="rounded-field border border-line bg-panel p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-semibold text-fg">{plan.name} Plan</span>
                <span className="text-base font-semibold text-accent">${plan.priceUsd} / mo</span>
              </div>
              <p className="mt-1 text-xs text-fg-2">
                {formatIdr(plan.priceIdr)} / 30 days · {plan.credits.toLocaleString("en-US")} AI Credits/day · Locked from database
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="customer-name"
                className="block text-[11px] font-semibold tracking-wider text-fg-2"
              >
                NAMA LENGKAP <span className="text-danger">*</span>
              </label>
              <Input
                id="customer-name"
                name="customerName"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
                placeholder="Masukkan nama lengkap Anda"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                error={Boolean(nameError)}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "customer-name-error" : "customer-name-hint"}
              />
              {nameError ? (
                <p id="customer-name-error" role="alert" className="text-xs text-danger">
                  {nameError}
                </p>
              ) : (
                <p id="customer-name-hint" className="text-[11px] text-fg-2">
                  Used as payer name on your NeoPay invoice.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <p
                id="payment-method-label"
                className="text-[11px] font-semibold tracking-wider text-fg-2"
              >
                METODE PEMBAYARAN (QRIS &amp; VA)
              </p>

              <div
                role="radiogroup"
                aria-labelledby="payment-method-label"
                className="grid grid-cols-2 gap-2.5"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={payType === "va"}
                  onClick={() => selectPayType("va")}
                  className={cn(
                    "focus-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border px-3 text-xs font-semibold transition",
                    payType === "va"
                      ? "border-accent bg-[#1B3244] text-fg"
                      : "border-line-control bg-control text-[#E5E5E5] hover:bg-[#3D3D3D]",
                  )}
                >
                  <Landmark className="h-4 w-4 shrink-0" />
                  <span>Virtual Account (VA)</span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={payType === "qris"}
                  onClick={() => selectPayType("qris")}
                  className={cn(
                    "focus-ring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border px-3 text-xs font-semibold transition",
                    payType === "qris"
                      ? "border-accent bg-[#1B3244] text-fg"
                      : "border-line-control bg-control text-[#E5E5E5] hover:bg-[#3D3D3D]",
                  )}
                >
                  <QrCode className="h-4 w-4 shrink-0" />
                  <span>QRIS</span>
                </button>
              </div>

              {payType === "va" ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {VA_CHANNELS.map((ch) => (
                    <button
                      key={ch.code}
                      type="button"
                      onClick={() => setVaBank(ch.code)}
                      className={cn(
                        "focus-ring min-h-[44px] rounded-[10px] border px-3 text-xs font-medium transition",
                        vaBank === ch.code
                          ? "border-accent bg-[#1B3244] font-semibold text-fg"
                          : "border-line bg-panel text-fg-2 hover:text-fg",
                      )}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-[10px] border border-accent bg-[#1B3244] px-3.5 py-2.5 text-center text-xs font-medium text-fg">
                  QRIS All Payment (GoPay, OVO, DANA, ShopeePay, Mobile Banking)
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-line pt-3 text-xs">
              <div className="flex justify-between gap-2 text-fg-2">
                <span>Plan Subtotal (Database)</span>
                <span>{formatIdr(plan.priceIdr)}</span>
              </div>
              <div className="flex justify-between gap-2 text-fg-2">
                <span>NeoPay Admin Fee ({payType === "qris" ? "QRIS" : "VA"})</span>
                <span className={displayAdminFee === 0 ? "font-medium text-success" : undefined}>
                  {displayAdminFee === 0 ? "Rp0 (Gratis)" : formatIdr(displayAdminFee)}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-t border-line pt-2 text-fg-2">
                <span className="font-semibold text-fg">Total Payable</span>
                <span className="text-sm font-bold text-fg">{formatIdr(displayTotal)}</span>
              </div>
            </div>

            <Button
              type="submit"
              variant="secondary"
              disabled={busy || hasActiveSameMethod}
              className="w-full"
            >
              {submitLabel}
            </Button>
          </form>

          {/* Right card: Payment Instructions */}
          <section className="space-y-4 rounded-card border-[1.5px] border-accent bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold text-fg">Payment Instructions</h2>
                <p className="text-xs text-fg-2">
                  {invoice ? `${invoice.method} (type: ${invoice.type})` : `${selectedMethod} (type: ${payType})`}
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold",
                  invoice?.status === "PAID"
                    ? "border-success bg-[#1A2B24] text-success"
                    : invoice?.status === "EXPIRED"
                      ? "border-danger bg-danger/10 text-danger"
                      : "border-warning bg-[#362B16] text-[#FBBF24]",
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    invoice?.status === "PAID"
                      ? "bg-success"
                      : invoice?.status === "EXPIRED"
                        ? "bg-danger"
                        : "bg-warning",
                  )}
                />
                {invoice?.status ?? "READY"}
              </span>
            </div>

            {invoice?.status === "UNPAID" && remainingSec > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-field border border-warning/60 bg-[#2A241A] px-3.5 py-2.5 text-xs text-[#FBBF24]">
                <span className="inline-flex items-center gap-2 font-medium">
                  <Clock className="h-4 w-4 shrink-0" />
                  Batas waktu pembayaran (25 menit)
                </span>
                <span className="font-mono text-sm font-bold">{formatCountdown(remainingSec)}</span>
              </div>
            )}

            {invoice?.status === "EXPIRED" && (
              <div className="flex items-center gap-2 rounded-field border border-danger/50 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
                <Clock className="h-4 w-4 shrink-0" />
                <span>Waktu pembayaran 25 menit telah habis. Silakan buat invoice baru.</span>
              </div>
            )}

            <div className="space-y-3 rounded-[14px] border border-line bg-code p-5">
              <p className="text-[11px] font-semibold tracking-wider text-fg-2">
                {invoice?.type === "qris" || (!invoice && payType === "qris")
                  ? "QRIS PAYMENT CODE"
                  : "VIRTUAL ACCOUNT NUMBER (PAYMENT CODE)"}
              </p>

              {invoice?.paymentCode ? (
                invoice.type === "qris" ? (
                  <div className="flex flex-col items-center gap-3 text-center">
                    {isImageSource(invoice.paymentCode) ? (
                      <div className="rounded-xl bg-white p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={invoice.paymentCode}
                          alt="NeoPay QRIS Payment Code"
                          width={176}
                          height={176}
                          className="h-44 w-44 object-contain"
                        />
                      </div>
                    ) : (
                      <p className="w-full break-all rounded-lg border border-line bg-panel p-3 font-mono text-xs text-[#6CB9ED]">
                        {invoice.paymentCode}
                      </p>
                    )}
                    <p className="text-xs text-fg-2">
                      Scan via GoPay, OVO, DANA, ShopeePay, or Indonesian mobile banking apps.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(invoice.paymentCode!);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
                      }}
                      className="focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line-control bg-card px-3 py-1.5 text-xs font-semibold text-fg hover:bg-control"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copied" : "Copy QRIS Payload"}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="break-all font-mono text-2xl font-bold text-[#6CB9ED]">
                      {invoice.paymentCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(invoice.paymentCode!);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
                      }}
                      className="focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line-control bg-card px-3 py-1.5 text-xs font-semibold text-fg hover:bg-control"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copied" : "Copy Code"}
                    </button>
                  </div>
                )
              ) : (
                <p className="text-sm text-fg-2">
                  Isi Nama Lengkap dan pilih metode QRIS atau Virtual Account, lalu klik &quot;
                  {payType === "qris" ? "Generate QRIS Invoice" : "Generate Payment Invoice"}&quot;.
                </p>
              )}
            </div>

            <div className="space-y-2 rounded-field border border-line bg-panel p-4 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-fg-2">Nama Lengkap</span>
                <span className="truncate font-semibold text-fg">
                  {invoice?.customerName || customerName.trim() || "-"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-2">Email</span>
                <span className="truncate text-fg">{userEmail}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-2">Mitra Reference</span>
                <span className="font-mono text-fg">{invoice?.mitraReference ?? "-"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-2">SanPay Reference</span>
                <span className="font-mono text-fg">{invoice?.sanpayReference ?? "-"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-2">Price Source</span>
                <span className="font-mono font-semibold text-success">
                  DB: subscription_plans.{plan.id}
                </span>
              </div>
            </div>

            <Button
              type="button"
              disabled={!invoice || busy || checkCooldownSec > 0 || invoice.status === "EXPIRED"}
              onClick={() => void refreshStatus()}
              className="w-full"
            >
              {invoice?.status === "PAID"
                ? "Payment Confirmed"
                : checkCooldownSec > 0
                  ? `Tunggu ${checkCooldownSec}s...`
                  : "Check Payment Status"}
            </Button>

            {statusNote && (
              <p aria-live="polite" className="text-center text-xs text-fg-2">
                {statusNote}
              </p>
            )}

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
