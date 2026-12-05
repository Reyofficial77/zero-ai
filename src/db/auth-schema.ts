import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  passwordHash: text("password_hash"),
  provider: text("provider", { enum: ["google", "github", "email"] }).notNull().default("email"),
  preferredModel: text("preferred_model").notNull().default("gemini-4-hydrogen"),
  plan: text("plan", { enum: ["free", "pro", "pro_max"] }).notNull().default("free"),
  planExpiresAt: timestamp("plan_expires_at", { withTimezone: true }),
  dailyTokensUsed: integer("daily_tokens_used").notNull().default(0),
  quotaResetAt: timestamp("quota_reset_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
  },
  (t) => [unique("oauth_provider_account").on(t.provider, t.providerAccountId)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    sessionToken: text("session_token").notNull().unique(),
    rememberMe: boolean("remember_me").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipHash: text("ip_hash"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

export const subscriptionPlans = pgTable("subscription_plans", {
  id: text("id", { enum: ["free", "pro", "pro_max"] }).primaryKey(),
  name: text("name").notNull(),
  priceUsd: integer("price_usd").notNull(),
  priceIdr: integer("price_idr").notNull(),
  credits: integer("credits").notNull(),
  dailyTokens: integer("daily_tokens").notNull(),
  tagline: text("tagline").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const paymentInvoices = pgTable(
  "payment_invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    customerName: text("customer_name").notNull().default(""),
    mitraReference: text("mitra_reference").notNull().unique(),
    sanpayReference: text("sanpay_reference").unique(),
    targetPlan: text("target_plan", { enum: ["pro", "pro_max"] }).notNull(),
    type: text("type", { enum: ["qris", "va"] }).notNull(),
    method: text("method").notNull(),
    amount: integer("amount").notNull(),
    totalAmount: integer("total_amount").notNull(),
    paymentCode: text("payment_code"),
    status: text("status", { enum: ["UNPAID", "PAID", "EXPIRED"] }).notNull().default("UNPAID"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("invoices_user_idx").on(t.userId, t.createdAt)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

export const customizations = pgTable(
  "customizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["mcp", "skill"] }).notNull(),
    name: text("name").notNull(),
    description: text("description"),
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
    content: text("content"),
    enabled: boolean("enabled").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("customizations_user_idx").on(t.userId)],
);
