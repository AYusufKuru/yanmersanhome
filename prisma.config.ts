import "dotenv/config";
import { defineConfig } from "prisma/config";

if (process.env.VERCEL) {
  process.env.PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK ??= "1";
}

function migrationUrl() {
  const direct =
    process.env.DIRECT_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim();
  if (direct) {
    return direct;
  }
  const database = process.env.DATABASE_URL ?? "";
  return database.replace("-pooler.", ".");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: migrationUrl(),
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
});
