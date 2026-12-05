import { eq } from "drizzle-orm";
import { authDb, paymentInvoices, users } from "@/db/auth";

/** Idempoten: hanya menaikkan paket sekali jika invoice berstatus UNPAID -> PAID. */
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
