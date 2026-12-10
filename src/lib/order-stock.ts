import "server-only";

import type { prisma } from "@/lib/db";

type StockClient = Pick<typeof prisma, "orderItem" | "product">;

/**
 * Decrements stock for every line of the order. Returns false (and changes
 * nothing that the caller's transaction will keep) if a product is gone,
 * inactive or short; the caller must roll back.
 */
export async function takeOrderStock(tx: StockClient, orderId: string) {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
  });
  for (const item of items) {
    if (!item.productId) {
      return false;
    }
    const moved = await tx.product.updateMany({
      where: {
        id: item.productId,
        status: "ACTIVE",
        stock: { gte: item.quantity },
      },
      data: { stock: { decrement: item.quantity } },
    });
    if (moved.count !== 1) {
      return false;
    }
  }
  return true;
}

/** Puts the order's quantities back; products deleted since are skipped. */
export async function restoreOrderStock(tx: StockClient, orderId: string) {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { productId: true, quantity: true },
  });
  for (const item of items) {
    if (!item.productId) {
      continue;
    }
    await tx.product.updateMany({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
  }
}
