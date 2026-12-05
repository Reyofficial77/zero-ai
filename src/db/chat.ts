import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./chat-schema";

let client: ReturnType<typeof create> | null = null;

function create() {
  const url = process.env.CHAT_DATABASE_URL;
  if (!url) throw new Error("CHAT_DATABASE_URL is not set");
  return drizzle(neon(url), { schema });
}

/** DB Chat: threads, messages + pgvector. */
export function chatDb() {
  return (client ??= create());
}

export * from "./chat-schema";
