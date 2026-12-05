import { eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, paymentInvoices } from "@/db/auth";
import { json } from "@/lib/api";
import { markInvoicePaid } from "@/lib/billing";
import { checkStatus } from "@/lib/neopay";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const webhookSchema = z.object({
  status: z.string(),
  mitra_reference: z.string().min(1).max(120),
  sanpay_reference: z.string().optional(),
  amount: z.number().optional(),
  total_amount: z.number().optional(),
});

export async function POST(req: Request) {
  const rl = await rateLimit(`neopay-webhook:${clientIp(req)}`, 60, 60);
  if (!rl.ok) return json({ error: "Rate limit exceeded" }, 429);

  const parsed = webhookSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "Invalid webhook payload" }, 400);

  const [existing] = await authDb()
    .select({ id: paymentInvoices.id, status: paymentInvoices.status })
    .from(paymentInvoices)
    .where(eq(paymentInvoices.mitraReference, parsed.data.mitra_reference))
    .limit(1);

  // Hindari outbound API call jika referensi tidak dikenal atau sudah PAID.
  if (!existing || existing.status === "PAID") {
    return json({ ok: true });
  }

  // Verifikasi server-to-server ke NeoPay sebelum mengaktifkan paket.
  const verified = await checkStatus(parsed.data.mitra_reference).catch(() => "UNPAID");
  if (verified === "PAID") {
    await markInvoicePaid(parsed.data.mitra_reference);
  }
  return json({ ok: true });
}
