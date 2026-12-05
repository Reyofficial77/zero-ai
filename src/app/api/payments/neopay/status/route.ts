import { and, eq } from "drizzle-orm";
import { authDb, paymentInvoices } from "@/db/auth";
import { json, requireUser } from "@/lib/api";
import { markInvoicePaid } from "@/lib/billing";
import { checkStatus } from "@/lib/neopay";

export async function GET(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;
  const ref = new URL(req.url).searchParams.get("reference");
  if (!ref) return json({ error: "Missing reference" }, 400);

  const [inv] = await authDb()
    .select()
    .from(paymentInvoices)
    .where(and(eq(paymentInvoices.mitraReference, ref), eq(paymentInvoices.userId, user.id)))
    .limit(1);
  if (!inv) return json({ error: "Invoice not found" }, 404);
  if (inv.status === "PAID") return json({ invoice: inv });

  const remote = await checkStatus(ref).catch(() => inv.status);
  if (remote === "PAID") {
    const updated = await markInvoicePaid(ref);
    return json({ invoice: updated ?? inv });
  }
  return json({ invoice: inv });
}
