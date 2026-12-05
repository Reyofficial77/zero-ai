import { z } from "zod";
import { json } from "@/lib/api";
import { markInvoicePaid } from "@/lib/billing";
import { checkStatus } from "@/lib/neopay";

const webhookSchema = z.object({
  status: z.string(),
  mitra_reference: z.string().min(1),
  sanpay_reference: z.string().optional(),
  amount: z.number().optional(),
  total_amount: z.number().optional(),
});

export async function POST(req: Request) {
  const parsed = webhookSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: "Invalid webhook payload" }, 400);

  // Verifikasi server-to-server ke NeoPay (bukan percaya payload body mentah) sebelum upgrade paket.
  const verified = await checkStatus(parsed.data.mitra_reference).catch(() => "UNPAID");
  if (verified === "PAID") {
    await markInvoicePaid(parsed.data.mitra_reference);
  }
  return json({ ok: true });
}
