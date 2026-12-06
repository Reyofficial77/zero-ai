import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { authDb, paymentInvoices } from "@/db/auth";
import { ensureAuthSchema } from "@/db/ensure-schema";
import { json, requireUser } from "@/lib/api";
import {
  PAYMENT_TIMEOUT_MS,
  expireInvoiceIfPastDue,
  serializeInvoice,
  type SerializedInvoice,
} from "@/lib/billing";
import { NEOPAY_ADMIN_FEES } from "@/lib/constants";
import { createInvoice } from "@/lib/neopay";
import { getPaidPlanFromDb } from "@/lib/plans-db";
import { rateLimit } from "@/lib/rate-limit";

const schema = z
  .object({
    targetPlan: z.enum(["pro", "pro_max"]),
    customerName: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter")
      .max(100, "Nama lengkap maksimal 100 karakter"),
    type: z.enum(["qris", "va"]),
    method: z.enum(["QRIS", "BCA", "MANDIRI"]),
  })
  .strict()
  .refine(
    (d) => (d.type === "qris" ? d.method === "QRIS" : d.method === "BCA" || d.method === "MANDIRI"),
    {
      message: "Metode pembayaran tidak sesuai dengan tipe yang dipilih",
      path: ["method"],
    },
  );

type CreateResult = { status: number; body: { invoice?: SerializedInvoice; reused?: boolean; error?: string } };

export const runtime = "nodejs";

/** Mencegah race condition / request ganda secara bersamaan dari satu user+metode. */
const inFlightCreates = new Map<string, Promise<CreateResult>>();

export async function POST(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid payment parameters";
    return json({ error: firstIssue }, 400);
  }

  const { targetPlan, customerName, type, method } = parsed.data;
  const dedupKey = `${user.id}:${targetPlan}:${type}:${method}`;
  const existingFlight = inFlightCreates.get(dedupKey);
  if (existingFlight) {
    const result = await existingFlight;
    return json(result.body, result.status);
  }

  const task = (async (): Promise<CreateResult> => {
    await ensureAuthSchema();
    const db = authDb();

    // Cek invoice UNPAID terbaru untuk paket ini; kedaluwarsakan yang lewat 25 menit.
    const openRows = await db
      .select()
      .from(paymentInvoices)
      .where(
        and(
          eq(paymentInvoices.userId, user.id),
          eq(paymentInvoices.targetPlan, targetPlan),
          eq(paymentInvoices.status, "UNPAID"),
        ),
      )
      .orderBy(desc(paymentInvoices.createdAt))
      .limit(5);

    const activeUnpaid = [];
    for (const row of openRows) {
      const checked = await expireInvoiceIfPastDue(row);
      if (checked.status === "UNPAID") activeUnpaid.push(checked);
    }

    const reusable = activeUnpaid.find((inv) => inv.type === type && inv.method === method);
    if (reusable) {
      return { status: 200, body: { invoice: serializeInvoice(reusable), reused: true } };
    }

    const rl = await rateLimit(`neopay-create:${user.id}`, 5, 60);
    if (!rl.ok) {
      return {
        status: 429,
        body: { error: "Terlalu banyak permintaan pembuatan invoice. Silakan tunggu sebentar." },
      };
    }

    // Baca harga paket langsung dari database (PostgreSQL) untuk mencegah manipulasi nominal.
    const dbPlan = await getPaidPlanFromDb(targetPlan);
    if (!dbPlan) {
      return { status: 404, body: { error: "Paket tidak ditemukan atau tidak aktif di database" } };
    }

    // Jika user mengganti metode pembayaran, tandai invoice UNPAID lama sebagai EXPIRED.
    for (const stale of activeUnpaid) {
      await db.update(paymentInvoices).set({ status: "EXPIRED" }).where(eq(paymentInvoices.id, stale.id));
    }

    const mitraReference = `INV-ZERO-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    try {
      const neo = await createInvoice({
        amount: dbPlan.priceIdr,
        method,
        type,
        mitra_reference: mitraReference,
        customer_name: customerName,
        customer_email: user.email,
      });

      const expiresAt = new Date(Date.now() + PAYMENT_TIMEOUT_MS);
      const [invoice] = await db
        .insert(paymentInvoices)
        .values({
          userId: user.id,
          customerName,
          mitraReference: neo.mitra_reference,
          sanpayReference: neo.sanpay_reference,
          targetPlan,
          type,
          method: neo.method,
          amount: dbPlan.priceIdr,
          totalAmount: neo.total_amount > 0 ? neo.total_amount : dbPlan.priceIdr + NEOPAY_ADMIN_FEES[type],
          paymentCode: neo.payment_code,
          status: neo.status === "PAID" ? "PAID" : "UNPAID",
          expiresAt,
        })
        .returning();

      return { status: 201, body: { invoice: serializeInvoice(invoice), reused: false } };
    } catch (err) {
      return {
        status: 502,
        body: { error: (err as Error).message || "Failed to create NeoPay invoice" },
      };
    }
  })();

  inFlightCreates.set(dedupKey, task);
  try {
    const result = await task;
    return json(result.body, result.status);
  } finally {
    inFlightCreates.delete(dedupKey);
  }
}
