import { eq } from "drizzle-orm";
import { authDb, paymentInvoices, users } from "@/db/auth";

export const PAYMENT_WINDOW_MINUTES = 25;
export const PAYMENT_TIMEOUT_MS = PAYMENT_WINDOW_MINUTES * 60 * 1000;

export type PaymentInvoiceRow = typeof paymentInvoices.$inferSelect;

export type SerializedInvoice = {
  id: string;
  customerName: string;
  mitraReference: string;
  sanpayReference: string | null;
  targetPlan: "pro" | "pro_max";
  type: "qris" | "va";
  method: string;
  amount: number;
  totalAmount: number;
  paymentCode: string | null;
  status: "UNPAID" | "PAID" | "EXPIRED";
  expiresAt: string;
  createdAt: string;
};

export function getInvoiceExpiresAt(inv: Pick<PaymentInvoiceRow, "expiresAt" | "createdAt">): Date {
  return inv.expiresAt ?? new Date(inv.createdAt.getTime() + PAYMENT_TIMEOUT_MS);
}

export function serializeInvoice(inv: PaymentInvoiceRow): SerializedInvoice {
  return {
    id: inv.id,
    customerName: inv.customerName,
    mitraReference: inv.mitraReference,
    sanpayReference: inv.sanpayReference,
    targetPlan: inv.targetPlan,
    type: inv.type,
    method: inv.method,
    amount: inv.amount,
    totalAmount: inv.totalAmount,
    paymentCode: inv.paymentCode,
    status: inv.status,
    expiresAt: getInvoiceExpiresAt(inv).toISOString(),
    createdAt: inv.createdAt.toISOString(),
  };
}

/** Menandai invoice UNPAID menjadi EXPIRED jika sudah melewati batas 25 menit. */
export async function expireInvoiceIfPastDue(inv: PaymentInvoiceRow): Promise<PaymentInvoiceRow> {
  if (inv.status !== "UNPAID") return inv;
  const deadline = getInvoiceExpiresAt(inv);
  if (Date.now() < deadline.getTime()) return inv;

  const [updated] = await authDb()
    .update(paymentInvoices)
    .set({ status: "EXPIRED", expiresAt: deadline })
    .where(eq(paymentInvoices.id, inv.id))
    .returning();
  return updated ?? { ...inv, status: "EXPIRED", expiresAt: deadline };
}

/** Idempoten: hanya menaikkan paket sekali jika invoice belum PAID -> PAID. */
export async function markInvoicePaid(mitraReference: string) {
  const db = authDb();
  const [inv] = await db
    .select()
    .from(paymentInvoices)
    .where(eq(paymentInvoices.mitraReference, mitraReference))
    .limit(1);
  if (!inv) return null;
  if (inv.status === "PAID") return inv;

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const [updated] = await db
    .update(paymentInvoices)
    .set({ status: "PAID", paidAt: now })
    .where(eq(paymentInvoices.id, inv.id))
    .returning();
  await db
    .update(users)
    .set({ plan: inv.targetPlan, planExpiresAt: expiresAt, dailyTokensUsed: 0, updatedAt: now })
    .where(eq(users.id, inv.userId));
  return updated;
}
