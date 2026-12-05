import { z } from "zod";
import { authDb, paymentInvoices } from "@/db/auth";
import { json, requireUser } from "@/lib/api";
import { createInvoice } from "@/lib/neopay";
import { getPaidPlanFromDb } from "@/lib/plans-db";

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

export async function POST(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid payment parameters";
    return json({ error: firstIssue }, 400);
  }

  // Baca harga paket langsung dari database (PostgreSQL) untuk mencegah manipulasi nominal dari sisi klien.
  const dbPlan = await getPaidPlanFromDb(parsed.data.targetPlan);
  if (!dbPlan) {
    return json({ error: "Paket tidak ditemukan atau tidak aktif di database" }, 404);
  }

  const mitraReference = `INV-ZERO-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  try {
    const neo = await createInvoice({
      amount: dbPlan.priceIdr,
      method: parsed.data.method,
      type: parsed.data.type,
      mitra_reference: mitraReference,
      customer_name: parsed.data.customerName,
      customer_email: user.email,
    });

    const [invoice] = await authDb()
      .insert(paymentInvoices)
      .values({
        userId: user.id,
        customerName: parsed.data.customerName,
        mitraReference: neo.mitra_reference,
        sanpayReference: neo.sanpay_reference,
        targetPlan: parsed.data.targetPlan,
        type: parsed.data.type,
        method: neo.method,
        amount: dbPlan.priceIdr,
        totalAmount: neo.total_amount,
        paymentCode: neo.payment_code,
        status: neo.status === "PAID" ? "PAID" : "UNPAID",
      })
      .returning();

    return json({ invoice }, 201);
  } catch (err) {
    return json({ error: (err as Error).message || "Failed to create NeoPay invoice" }, 502);
  }
}
