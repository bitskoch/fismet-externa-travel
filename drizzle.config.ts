import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";
config({ path: process.env.ENV_FILE ?? ".env.local" });
export default defineConfig({ dialect: "postgresql", schema: "./db/schema.ts", out: "./drizzle", dbCredentials: { url: process.env.DATABASE_URL ?? "" } });
