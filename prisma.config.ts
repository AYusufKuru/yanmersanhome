import "dotenv/config";
import { defineConfig } from "prisma/config";

function migrationUrl() {
  const direct = process.env.DIRECT_URL?.trim();
  if (direct) {
    return direct;
  }
  const database = process.env.DATABASE_URL ?? "";
  try {
    const url = new URL(database);
    url.hostname = url.hostname.replace("-pooler", "");
    return url.toString();
  } catch {
    return database;
  }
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
