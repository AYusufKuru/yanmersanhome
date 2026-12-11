import "server-only";

import type { OfferEditorValues } from "@/components/admin/offer-editor";
import { prisma } from "@/lib/db";

/** Products and categories the editor can pick from. */
export async function editorOptions() {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { status: { in: ["ACTIVE", "DRAFT"] } },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        price: true,
        status: true,
        categoryId: true,
      },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, parentId: true },
    }),
  ]);
  return {
    products: products.map((product) => ({
      ...product,
      price: Number(product.price.toString()),
    })),
    categories,
  };
}

/** Date as a datetime-local value in Turkey time. */
export function localInput(date: Date | null) {
  if (!date) {
    return "";
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Istanbul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

function plain(value: { toString(): string } | null) {
  return value === null
    ? ""
    : Number(value.toString()).toString().replace(".", ",");
}

export async function offerValues(
  id: string,
): Promise<OfferEditorValues | null> {
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: {
      products: { select: { productId: true } },
      categories: { select: { categoryId: true } },
    },
  });
  if (!offer) {
    return null;
  }
  return {
    id: offer.id,
    name: offer.name,
    kind: offer.kind,
    scope: offer.scope,
    minQuantity: String(offer.minQuantity),
    rewardQuantity: String(offer.rewardQuantity),
    percent: offer.percent ? String(offer.percent) : "",
    discountMode:
      offer.kind === "SPEND_DISCOUNT" && offer.amount !== null
        ? "AMOUNT"
        : "PERCENT",
    amount: plain(offer.amount),
    minSubtotal: plain(offer.minSubtotal),
    maxApplications:
      offer.maxApplications === null ? "" : String(offer.maxApplications),
    combinesWithCoupon: offer.combinesWithCoupon,
    startsAt: localInput(offer.startsAt),
    endsAt: localInput(offer.endsAt),
    active: offer.active,
    productIds: offer.products.map((item) => item.productId),
    categoryIds: offer.categories.map((item) => item.categoryId),
  };
}
