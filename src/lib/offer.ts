import "server-only";

import { prisma } from "@/lib/db";
import {
  offerLabel,
  ruleCovers,
  ruleProblem,
  type OfferRule,
} from "@/lib/offer-rules";

type OfferDb = Pick<typeof prisma, "offer" | "category">;

function kurus(value: { toString(): string } | null) {
  return value === null ? null : Math.round(Number(value.toString()) * 100);
}

/** Category ids with all their sub-categories. */
async function withDescendants(db: OfferDb, roots: string[]) {
  if (roots.length === 0) {
    return new Set<string>();
  }
  const all = await db.category.findMany({
    select: { id: true, parentId: true },
  });
  const children = new Map<string, string[]>();
  for (const category of all) {
    if (category.parentId) {
      children.set(category.parentId, [
        ...(children.get(category.parentId) ?? []),
        category.id,
      ]);
    }
  }
  const found = new Set<string>();
  const queue = [...roots];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (!found.has(id)) {
      found.add(id);
      queue.push(...(children.get(id) ?? []));
    }
  }
  return found;
}

/**
 * Active campaigns as engine rules. Pass the transaction client when called
 * inside a transaction, otherwise the query waits for a second pool
 * connection while the transaction holds one.
 */
export async function loadOfferRules(
  db: OfferDb = prisma,
  now = new Date(),
): Promise<OfferRule[]> {
  const rows = await db.offer.findMany({
    where: {
      active: true,
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }],
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      kind: true,
      scope: true,
      minQuantity: true,
      rewardQuantity: true,
      percent: true,
      amount: true,
      minSubtotal: true,
      maxApplications: true,
      combinesWithCoupon: true,
      startsAt: true,
      endsAt: true,
      products: { select: { productId: true } },
      categories: { select: { categoryId: true } },
    },
  });
  const rules: OfferRule[] = [];
  for (const row of rows) {
    const categoryIds =
      row.scope === "CATEGORIES"
        ? await withDescendants(
            db,
            row.categories.map((item) => item.categoryId),
          )
        : null;
    rules.push({
      id: row.id,
      name: row.name,
      kind: row.kind,
      productIds:
        row.scope === "PRODUCTS"
          ? new Set(row.products.map((item) => item.productId))
          : row.scope === "CATEGORIES"
            ? new Set<string>()
            : null,
      categoryIds,
      minQuantity: row.minQuantity,
      rewardQuantity: row.rewardQuantity,
      percent: row.percent,
      amountKurus: kurus(row.amount),
      minSubtotalKurus: kurus(row.minSubtotal),
      maxApplications: row.maxApplications,
      combinesWithCoupon: row.combinesWithCoupon,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
    });
  }
  return rules;
}

/** Labels of the campaigns a product takes part in. */
export async function offerLabelsForProduct(product: {
  id: string;
  categoryId: string;
}) {
  const rules = await loadOfferRules();
  return rules
    .filter(
      (rule) =>
        ruleProblem(rule) === null &&
        ruleCovers(rule, product.id, product.categoryId),
    )
    .map((rule) => offerLabel(rule));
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
