import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

function connectionClosed(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }
  if ("code" in error && error.code === "P1017") {
    return true;
  }
  const message =
    "message" in error && typeof error.message === "string"
      ? error.message
      : "";
  return (
    message.includes("closed the connection") ||
    message.includes("Connection terminated")
  );
}

function databaseUrl(raw: string) {
  try {
    const url = new URL(raw);
    const mode = url.searchParams.get("sslmode");
    if (mode === "prefer" || mode === "require" || mode === "verify-ca") {
      url.searchParams.set("sslmode", "verify-full");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function createPrisma() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("DATABASE_URL tanımlı değil.");
  }
  const connectionString = databaseUrl(raw);

  const host = new URL(connectionString).hostname;
  const pool = new Pool({
    connectionString,
    max: host === "localhost" || host === "127.0.0.1" ? 1 : 10,
  });
  const client = new PrismaClient({
    adapter: new PrismaPg(pool),
  });

  return client.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          try {
            return await query(args);
          } catch (error) {
            if (!connectionClosed(error)) {
              throw error;
            }
            return query(args);
          }
        },
      },
    },
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrisma>;
  prismaTag?: string;
};

const prismaTag = "site-legal-identity";

if (
  process.env.NODE_ENV !== "production" &&
  globalForPrisma.prisma &&
  globalForPrisma.prismaTag !== prismaTag
) {
  void globalForPrisma.prisma.$disconnect().catch(() => undefined);
  globalForPrisma.prisma = undefined;
}

export const prisma = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaTag = prismaTag;
}
