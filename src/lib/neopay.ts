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

function getApiKey(): string {
  const raw = process.env.NEOPAY_API_KEY ?? "";
  const key = raw.trim().replace(/^["']|["']$/g, "");
  if (!key) throw new Error("NEOPAY_API_KEY is not set");
  return key;
}

function headers() {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    "User-Agent": "ZeroAI/1.0 (+https://zero-ai-official.vercel.app)",
    "X-API-KEY": getApiKey(),
  };
}

function parseJsonSafe<T>(raw: string): T | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as T;
    }
    return null;
  } catch {
    return null;
  }
}

function isCloudflareChallenge(res: Response, raw: string): boolean {
  if (res.headers.get("cf-mitigated")) return true;
  const server = res.headers.get("server")?.toLowerCase() ?? "";
  if (!server.includes("cloudflare")) return false;
  const body = raw.toLowerCase();
  return (
    body.includes("cloudflare") ||
    body.includes("attention required") ||
    body.includes("just a moment") ||
    body.includes("access denied")
  );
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
  const rawText = await res.text();
  const json = parseJsonSafe<{
    status?: string;
    message?: string;
    error?: string;
    data?: NeoPayInvoice;
  }>(rawText);

  if (!res.ok || json?.status !== "success" || !json.data) {
    console.error("[neopay:create_invoice]", {
      status: res.status,
      contentType: res.headers.get("content-type"),
      server: res.headers.get("server"),
      cfRay: res.headers.get("cf-ray"),
      cfMitigated: res.headers.get("cf-mitigated"),
      bodySnippet: rawText.slice(0, 300),
    });

    const remoteMessage = json?.message || json?.error;
    if (remoteMessage) throw new Error(remoteMessage);
    if (res.status === 403 && isCloudflareChallenge(res, rawText)) {
      throw new Error(
        "NeoPay menolak permintaan server (HTTP 403 / Cloudflare WAF). Cek IP whitelist / Cloudflare API di dashboard atau support NeoPay.",
      );
    }
    if (res.status === 403) {
      throw new Error(
        "NeoPay menolak permintaan (HTTP 403). Periksa NEOPAY_API_KEY dan izin akses API di dashboard NeoPay.",
      );
    }
    throw new Error(`NeoPay create_invoice failed (${res.status})`);
  }
  return json.data;
}

/** Verifikasi server-to-server. Dipakai oleh endpoint status dan webhook. */
export async function checkStatus(mitraReference: string): Promise<"PAID" | "UNPAID" | "EXPIRED"> {
  const url = `${NEOPAY_BASE_URL}?action=check_status&reference=${encodeURIComponent(mitraReference)}`;
  const res = await fetch(url, { headers: headers(), cache: "no-store" });
  const rawText = await res.text();
  const json = parseJsonSafe<{ status?: string; data?: { status?: string } }>(rawText);
  if (!res.ok) {
    console.error("[neopay:check_status]", {
      status: res.status,
      server: res.headers.get("server"),
      cfRay: res.headers.get("cf-ray"),
      bodySnippet: rawText.slice(0, 200),
    });
    return "UNPAID";
  }
  const raw = (json?.data?.status ?? json?.status ?? "").toString().toUpperCase();
  if (raw === "PAID") return "PAID";
  if (raw === "EXPIRED") return "EXPIRED";
  return "UNPAID";
}
