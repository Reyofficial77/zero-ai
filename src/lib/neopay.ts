import { NEOPAY_BASE_URL } from "@/lib/constants";

export type NeoPayType = "qris" | "va";

export type NeoPayInvoice = {
  sanpay_reference: string;
  mitra_reference: string;
  type: string;
  method: string;
  total_amount: number;
  payment_code: string;
  status: "UNPAID" | "PAID";
};

function headers() {
  const key = process.env.NEOPAY_API_KEY;
  if (!key) throw new Error("NEOPAY_API_KEY is not set");
  return { "Content-Type": "application/json", "X-API-KEY": key };
}

export async function createInvoice(input: {
  amount: number;
  method: string;
  type: NeoPayType;
  mitra_reference: string;
  customer_name: string;
  customer_email: string;
}): Promise<NeoPayInvoice> {
  const res = await fetch(`${NEOPAY_BASE_URL}?action=create_invoice`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(input),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as
    | { status: string; message?: string; data?: NeoPayInvoice }
    | null;
  if (!res.ok || json?.status !== "success" || !json.data) {
    throw new Error(json?.message ?? `NeoPay create_invoice failed (${res.status})`);
  }
  return json.data;
}

/** Verifikasi server-to-server. Dipakai oleh endpoint status dan webhook. */
export async function checkStatus(mitraReference: string): Promise<"PAID" | "UNPAID" | "EXPIRED"> {
  const url = `${NEOPAY_BASE_URL}?action=check_status&reference=${encodeURIComponent(mitraReference)}`;
  const res = await fetch(url, { headers: headers(), cache: "no-store" });
  const json = (await res.json().catch(() => null)) as
    | { status?: string; data?: { status?: string } }
    | null;
  const raw = (json?.data?.status ?? json?.status ?? "").toString().toUpperCase();
  if (raw === "PAID") return "PAID";
  if (raw === "EXPIRED") return "EXPIRED";
  return "UNPAID";
}
