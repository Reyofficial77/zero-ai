import { eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, paymentInvoices } from "@/db/auth";
import { ensureAuthSchema } from "@/db/ensure-schema";
import { json } from "@/lib/api";
import { markInvoicePaid } from "@/lib/billing";
import { checkStatus } from "@/lib/neopay";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const webhookSchema = z
  .object({
    status: z.string().optional(),
    mitra_reference: z.string().trim().max(120).optional(),
    sanpay_reference: z.string().optional(),
    amount: z.coerce.number().optional(),
    total_amount: z.coerce.number().optional(),
  })
  .passthrough();

async function parseWebhookBody(req: Request): Promise<Record<string, unknown>> {
  const raw = await req.text().catch(() => "");
  if (!raw.trim()) return {};

  const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(raw).entries());
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    if (raw.includes("=")) {
      return Object.fromEntries(new URLSearchParams(raw).entries());
    }
    return {};
  }
}

export async function GET() {
  return json({ ok: true, service: "zero-ai-neopay-webhook" }, 200);
}

export async function POST(req: Request) {
  try {
    try {
      const rl = await rateLimit(`neopay-webhook:${clientIp(req)}`, 60, 60);
      if (!rl.ok) return json({ error: "Rate limit exceeded" }, 429);
    } catch (err) {
      console.error("[neopay-webhook:rate-limit]", err);
    }

    const body = await parseWebhookBody(req);
    const parsed = webhookSchema.safeParse(body);
    if (!parsed.success) return json({ error: "Invalid webhook payload" }, 400);

    const mitraRef = parsed.data.mitra_reference;
    if (!mitraRef) {
      return json({ ok: true, message: "Webhook endpoint ready" }, 200);
    }

    await ensureAuthSchema();

    const [existing] = await authDb()
      .select({ id: paymentInvoices.id, status: paymentInvoices.status })
      .from(paymentInvoices)
      .where(eq(paymentInvoices.mitraReference, mitraRef))
      .limit(1);

    // Hindari outbound API call jika referensi tidak dikenal atau sudah PAID.
    if (!existing || existing.status === "PAID") {
      return json({ ok: true }, 200);
    }

    // Verifikasi server-to-server ke NeoPay sebelum mengaktifkan paket.
    const verified = await checkStatus(mitraRef).catch(() => "UNPAID");
    if (verified === "PAID") {
      await markInvoicePaid(mitraRef);
    }
    return json({ ok: true }, 200);
  } catch (err) {
    console.error("[neopay-webhook]", err);
    return json({ error: "Webhook processing failed" }, 500);
  }
}
