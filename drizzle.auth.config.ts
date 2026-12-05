import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/auth-schema.ts",
  out: "./drizzle/auth",
  dbCredentials: { url: process.env.AUTH_DATABASE_URL! },
});
