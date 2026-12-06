import { and, eq } from "drizzle-orm";
import { authDb, paymentInvoices } from "@/db/auth";
import { ensureAuthSchema } from "@/db/ensure-schema";
import { json, requireUser } from "@/lib/api";
import { expireInvoiceIfPastDue, markInvoicePaid, serializeInvoice } from "@/lib/billing";
import { checkStatus } from "@/lib/neopay";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;

  const rl = await rateLimit(`neopay-status:${user.id}`, 20, 60);
  if (!rl.ok) {
    return json({ error: "Terlalu sering mengecek status. Coba beberapa detik lagi." }, 429);
  }

  const ref = new URL(req.url).searchParams.get("reference");
  if (!ref) return json({ error: "Missing reference" }, 400);

  await ensureAuthSchema();
  const db = authDb();
  const [inv] = await db
    .select()
    .from(paymentInvoices)
    .where(and(eq(paymentInvoices.mitraReference, ref), eq(paymentInvoices.userId, user.id)))
    .limit(1);
  if (!inv) return json({ error: "Invoice not found" }, 404);
  if (inv.status === "PAID") return json({ invoice: serializeInvoice(inv) });

  const remote = await checkStatus(ref).catch(() => inv.status);
  if (remote === "PAID") {
    const updated = await markInvoicePaid(ref);
    return json({ invoice: serializeInvoice(updated ?? inv) });
  }

  if (remote === "EXPIRED" && inv.status !== "EXPIRED") {
    const [expiredRow] = await db
      .update(paymentInvoices)
      .set({ status: "EXPIRED" })
      .where(eq(paymentInvoices.id, inv.id))
      .returning();
    return json({ invoice: serializeInvoice(expiredRow ?? { ...inv, status: "EXPIRED" }) });
  }

  const finalInv = await expireInvoiceIfPastDue(inv);
  return json({ invoice: serializeInvoice(finalInv) });
}
