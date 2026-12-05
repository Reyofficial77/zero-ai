export type PlanId = "free" | "pro" | "pro_max";
export type Effort = "Low" | "Medium" | "High";

export type ModelDef = {
  id: string;
  name: string;
  effort: Effort;
  badge?: string;
  description: string;
  tier: "free" | "pro";
};

/** 6 model Gemini sesuai PRD F-04. `id` dipakai langsung sebagai nama model API. */
export const MODELS: ModelDef[] = [
  { id: "gemini-4-carbon", name: "Gemini 4 Carbon", effort: "High", badge: "Flagship", description: "Penalaran terdalam untuk beban kerja berat", tier: "pro" },
  { id: "gemini-4-argon", name: "Gemini 4 Argon", effort: "High", description: "Analisis dan kode kompleks", tier: "pro" },
  { id: "gemini-4-neon", name: "Gemini 4 Neon", effort: "Medium", description: "Seimbang untuk penulisan dan riset", tier: "pro" },
  { id: "gemini-4-hydrogen", name: "Gemini 4 Hydrogen", effort: "Medium", badge: "Best Use", description: "Model default harian", tier: "free" },
  { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", effort: "Low", description: "Cepat untuk tugas ringan", tier: "free" },
  { id: "gemini-3.6-flash", name: "Gemini 3.6 Flash", effort: "Low", description: "Paling hemat kuota", tier: "free" },
];

export const FALLBACK_MODEL = "gemini-3.8-flash";
export const MAX_OUTPUT_TOKENS = 8192;
export const EMBEDDING_DIMENSIONS = 768;
export const EMBEDDING_MODEL = "gemini-embedding-001";
export const NEOPAY_BASE_URL = "https://neopay.id/openapi.php";
export const NEOPAY_ADMIN_FEES = {
  qris: 0,
  va: 1500,
} as const;
export const IDR_PER_USD = 15000;

export type PlanDef = {
  id: PlanId;
  name: string;
  priceUsd: number;
  priceIdr: number;
  credits: number;
  dailyTokens: number;
  tagline: string;
  advantages: string[];
  limitations: string[];
};

export const PLANS: Record<PlanId, PlanDef> = {
  free: {
    id: "free",
    name: "Free",
    priceUsd: 0,
    priceIdr: 0,
    credits: 150,
    dailyTokens: 25_000,
    tagline: "Gratis selamanya",
    advantages: [
      "150 daily AI credits (25k tokens, resets daily)",
      "Gemini 4 Hydrogen, 3.8 Flash & 3.6 Flash",
      "Chat history, semantic search & share links",
      "File attachments & desktop/mobile sync",
    ],
    limitations: [
      "No Flagship Gemini 4 Carbon, Argon & Neon",
      "No Dedicated Code Workspace access",
      "Standard queue speed during peak traffic",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceUsd: 7,
    priceIdr: 105_000,
    credits: 1000,
    dailyTokens: 166_667,
    tagline: "Untuk alur kerja harian",
    advantages: [
      "1,000 daily AI credits (6.6x Free quota)",
      "All 6 models incl. Gemini 4 Carbon & Argon",
      "Dedicated Code Workspace unlocked",
      "Priority SSE streaming & larger uploads",
    ],
    limitations: [
      "Capped at 1,000 AI credits per day",
      "No early beta access to new Gemini releases",
    ],
  },
  pro_max: {
    id: "pro_max",
    name: "Pro Max",
    priceUsd: 20,
    priceIdr: 300_000,
    credits: 2500,
    dailyTokens: 416_667,
    tagline: "Untuk beban kerja berat",
    advantages: [
      "2,500 daily AI credits (16.6x Free quota)",
      "Heavy High-thinking on Gemini 4 Carbon",
      "Dedicated Code Workspace + fastest queue",
      "Early access to new Gemini models & tools",
    ],
    limitations: [
      "Highest monthly tier for heavy workloads",
      "Individual seat only (no team billing yet)",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "pro", "pro_max"];

export function defaultModelId(): string {
  const env = process.env.DEFAULT_AI_MODEL;
  return MODELS.some((m) => m.id === env) ? env! : "gemini-4-hydrogen";
}

export function getModel(id: string | null | undefined): ModelDef {
  const fallback = defaultModelId();
  return MODELS.find((m) => m.id === id) ?? MODELS.find((m) => m.id === fallback) ?? MODELS[3];
}

export function canUseModel(plan: PlanId, modelId: string): boolean {
  const m = MODELS.find((x) => x.id === modelId);
  if (!m) return false;
  return m.tier === "free" || plan !== "free";
}

export function formatIdr(n: number): string {
  return "Rp" + n.toLocaleString("id-ID");
}
