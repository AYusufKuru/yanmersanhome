import "server-only";

import { headers } from "next/headers";
import { prisma } from "@/lib/db";

const dayMs = 24 * 60 * 60 * 1000;

/** Visitor address as the host reports it (Vercel sets x-forwarded-for). */
export async function clientIp() {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || list.get("x-real-ip") || "").slice(0, 64);
}

export const rateLimitMessage =
  "Çok fazla deneme yapıldı. Biraz sonra yeniden deneyin.";

/**
 * Counts one request for `key` and reports whether the key had already used
 * `limit` requests in the last `windowMs`. Good enough against spam; not an
 * exact counter under heavy concurrency.
 */
export async function overLimit(key: string, limit: number, windowMs: number) {
  const since = new Date(Date.now() - windowMs);
  const used = await prisma.rateLimitHit.count({
    where: { key, createdAt: { gte: since } },
  });
  if (used >= limit) {
    return true;
  }
  await prisma.rateLimitHit.create({ data: { key: key.slice(0, 200) } });
  if (Math.random() < 0.02) {
    await prisma.rateLimitHit.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - 2 * dayMs) } },
    });
  }
  return false;
}

/** Per-visitor limit; `name` separates forms ("kayit", "soru", ...). */
export async function visitorOverLimit(
  name: string,
  limit: number,
  windowMs: number,
) {
  return overLimit(`${name}:${await clientIp()}`, limit, windowMs);
}
