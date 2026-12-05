import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/chat-schema.ts",
  out: "./drizzle/chat",
  dbCredentials: { url: process.env.CHAT_DATABASE_URL! },
});
