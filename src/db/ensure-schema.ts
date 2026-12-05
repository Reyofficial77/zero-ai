import { neon } from "@neondatabase/serverless";
import { PLAN_ORDER, PLANS } from "@/lib/constants";

let authReady: Promise<void> | null = null;
let chatReady: Promise<void> | null = null;

/** Membuat tabel DB Akun & seed subscription_plans secara idempoten jika DB belum dimigrasi. */
export async function ensureAuthSchema(): Promise<void> {
  if (authReady) return authReady;
  const run = (async () => {
    const url = process.env.AUTH_DATABASE_URL;
    if (!url) throw new Error("AUTH_DATABASE_URL is not set");
    const sql = neon(url);

    await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;

    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text NOT NULL UNIQUE,
        name text,
        avatar_url text,
        password_hash text,
        provider text NOT NULL DEFAULT 'email',
        preferred_model text NOT NULL DEFAULT 'gemini-4-hydrogen',
        plan text NOT NULL DEFAULT 'free',
        plan_expires_at timestamptz,
        daily_tokens_used integer NOT NULL DEFAULT 0,
        quota_reset_at timestamptz NOT NULL DEFAULT now(),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS oauth_accounts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        provider text NOT NULL,
        provider_account_id text NOT NULL,
        access_token text,
        refresh_token text,
        expires_at timestamptz,
        CONSTRAINT oauth_provider_account UNIQUE (provider, provider_account_id)
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS sessions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        session_token text NOT NULL UNIQUE,
        remember_me boolean NOT NULL DEFAULT false,
        expires_at timestamptz NOT NULL,
        ip_hash text,
        revoked_at timestamptz
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)`;

    await sql`
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash text NOT NULL UNIQUE,
        expires_at timestamptz NOT NULL,
        used_at timestamptz
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS subscription_plans (
        id text PRIMARY KEY,
        name text NOT NULL,
        price_usd integer NOT NULL,
        price_idr integer NOT NULL,
        credits integer NOT NULL,
        daily_tokens integer NOT NULL,
        tagline text NOT NULL,
        is_active boolean NOT NULL DEFAULT true,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `;

    for (const id of PLAN_ORDER) {
      const p = PLANS[id];
      await sql`
        INSERT INTO subscription_plans (id, name, price_usd, price_idr, credits, daily_tokens, tagline, is_active)
        VALUES (${p.id}, ${p.name}, ${p.priceUsd}, ${p.priceIdr}, ${p.credits}, ${p.dailyTokens}, ${p.tagline}, true)
        ON CONFLICT (id) DO NOTHING
      `;
    }

    await sql`
      CREATE TABLE IF NOT EXISTS payment_invoices (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        customer_name text NOT NULL DEFAULT '',
        mitra_reference text NOT NULL UNIQUE,
        sanpay_reference text UNIQUE,
        target_plan text NOT NULL,
        type text NOT NULL,
        method text NOT NULL,
        amount integer NOT NULL,
        total_amount integer NOT NULL,
        payment_code text,
        status text NOT NULL DEFAULT 'UNPAID',
        paid_at timestamptz,
        expires_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`ALTER TABLE payment_invoices ADD COLUMN IF NOT EXISTS customer_name text NOT NULL DEFAULT ''`;
    await sql`ALTER TABLE payment_invoices ADD COLUMN IF NOT EXISTS expires_at timestamptz`;
    await sql`CREATE INDEX IF NOT EXISTS invoices_user_idx ON payment_invoices (user_id, created_at)`;

    await sql`
      CREATE TABLE IF NOT EXISTS rate_limits (
        key text PRIMARY KEY,
        count integer NOT NULL DEFAULT 0,
        window_start timestamptz NOT NULL DEFAULT now()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS customizations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        kind text NOT NULL,
        name text NOT NULL,
        description text,
        config jsonb NOT NULL DEFAULT '{}'::jsonb,
        content text,
        enabled boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS customizations_user_idx ON customizations (user_id)`;
  })();

  authReady = run.catch((err) => {
    authReady = null;
    throw err;
  });
  return authReady;
}

/** Membuat tabel DB Chat (+ pgvector) secara idempoten jika DB belum dimigrasi. */
export async function ensureChatSchema(): Promise<void> {
  if (chatReady) return chatReady;
  const run = (async () => {
    const url = process.env.CHAT_DATABASE_URL;
    if (!url) throw new Error("CHAT_DATABASE_URL is not set");
    const sql = neon(url);

    await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;
    await sql`CREATE EXTENSION IF NOT EXISTS vector`;

    await sql`
      CREATE TABLE IF NOT EXISTS threads (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL,
        title text NOT NULL DEFAULT 'New Chat',
        active_model text NOT NULL DEFAULT 'gemini-4-hydrogen',
        mode text NOT NULL DEFAULT 'chat',
        is_pinned boolean NOT NULL DEFAULT false,
        share_token text UNIQUE,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS threads_user_updated_idx ON threads (user_id, updated_at)`;

    await sql`
      CREATE TABLE IF NOT EXISTS messages (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        thread_id uuid NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
        role text NOT NULL,
        content text NOT NULL,
        model_used text,
        thinking_level text,
        token_count integer NOT NULL DEFAULT 0,
        feedback text,
        attachments jsonb,
        embedding vector(768),
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS messages_thread_idx ON messages (thread_id, created_at)`;
    try {
      await sql`CREATE INDEX IF NOT EXISTS messages_embedding_idx ON messages USING hnsw (embedding vector_cosine_ops)`;
    } catch {
      /* abaikan jika sudah dibuat oleh migrasi */
    }
  })();

  chatReady = run.catch((err) => {
    chatReady = null;
    throw err;
  });
  return chatReady;
}
