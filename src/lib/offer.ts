import "server-only";

import { prisma } from "@/lib/db";

export type ProductOffer = {
  minQuantity: number;
  percent: number;
};

export function offerLabel(offer: ProductOffer) {
  return `${offer.minQuantity} ürün alana %${offer.percent} indirim`;
}

// Pass the transaction client when called inside a transaction, otherwise the
// query waits for a second pool connection while the transaction holds one.
export async function offersForProducts(
  productIds: string[],
  db: Pick<typeof prisma, "offerProduct"> = prisma,
) {
  const unique = [...new Set(productIds)];
  const map = new Map<string, ProductOffer>();
  if (unique.length === 0) {
    return map;
  }

  const rows = await db.offerProduct.findMany({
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

/**
 * How many other people have the product in a cart or wishlist. One cart or
 * wishlist counts once (a cart holding two sizes is one person), only lists
 * touched in the last 7 days count, and the visitor's own list is left out so
 * nobody is shown themselves as "demand".
 */
export async function productDemand(
  productId: string,
  own: { inCart: boolean; inWishlist: boolean },
) {
  const recent = { updatedAt: { gte: new Date(Date.now() - 7 * 86_400_000) } };
  const [carts, wishlists] = await Promise.all([
    prisma.cart.count({
      where: {
        items: { some: { productId, quantity: { gt: 0 } } },
        ...recent,
      },
    }),
    prisma.wishlist.count({
      where: { items: { some: { productId } }, ...recent },
    }),
  ]);
  return {
    carts: Math.max(carts - (own.inCart ? 1 : 0), 0),
    wishlists: Math.max(wishlists - (own.inWishlist ? 1 : 0), 0),
  };
}
