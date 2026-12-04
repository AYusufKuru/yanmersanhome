import "server-only";

import { prisma } from "@/lib/db";

export type ProductOffer = {
  minQuantity: number;
  percent: number;
};

export function offerLabel(offer: ProductOffer) {
  return `${offer.minQuantity} ürün alana %${offer.percent} indirim`;
}

export async function offersForProducts(productIds: string[]) {
  const unique = [...new Set(productIds)];
  const map = new Map<string, ProductOffer>();
  if (unique.length === 0) {
    return map;
  }

  const rows = await prisma.offerProduct.findMany({
    where: { productId: { in: unique }, offer: { active: true } },
    select: {
      productId: true,
      offer: { select: { minQuantity: true, percent: true } },
    },
  });
  for (const row of rows) {
    const next = {
      minQuantity: row.offer.minQuantity,
      percent: row.offer.percent,
    };
    const current = map.get(row.productId);
    if (!current || next.percent > current.percent) {
      map.set(row.productId, next);
    }
  }
  return map;
}

export async function recentBuyers(productId: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const rows = await prisma.orderItem.findMany({
    where: {
      productId,
      order: {
        createdAt: { gte: since },
        status: { in: ["PAID", "PREPARING", "SHIPPED", "DELIVERED"] },
      },
    },
    distinct: ["orderId"],
    select: { orderId: true },
  });
  return rows.length;
}

export async function productDemand(productId: string) {
  const [carts, wishlists] = await Promise.all([
    prisma.cartItem.count({
      where: { productId, quantity: { gt: 0 } },
    }),
    prisma.wishlistItem.count({ where: { productId } }),
  ]);
  return { carts, wishlists };
}
