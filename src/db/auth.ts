import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./auth-schema";

let client: ReturnType<typeof create> | null = null;

function create() {
  const url = process.env.AUTH_DATABASE_URL;
  if (!url) throw new Error("AUTH_DATABASE_URL is not set");
  return drizzle(neon(url), { schema });
}

/** DB Akun: users, sessions, payment_invoices, rate_limits, customizations. */
export function authDb() {
  return (client ??= create());
}

export * from "./auth-schema";
