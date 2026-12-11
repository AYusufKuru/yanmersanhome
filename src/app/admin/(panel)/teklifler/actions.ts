"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { offerData, offerIssue, offerSchema } from "@/lib/admin/offer-schema";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type OfferFormState = { error?: string };

function refreshOffers() {
  revalidatePath("/", "layout");
}

function done(notice: string): never {
  redirect(`/admin/teklifler?bildirim=${notice}&iz=${Date.now()}`);
}

function money(kurus: number | null) {
  return kurus === null ? null : (kurus / 100).toFixed(2);
}

async function parse(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "");
  const parsed = offerSchema.safeParse({
    name: text("name"),
    kind: text("kind"),
    scope: text("scope"),
    minQuantity: text("minQuantity"),
    rewardQuantity: text("rewardQuantity"),
    percent: text("percent"),
    discountMode: text("discountMode") || "PERCENT",
    amount: text("amount"),
    minSubtotal: text("minSubtotal"),
    maxApplications: text("maxApplications"),
    combinesWithCoupon: formData.get("combinesWithCoupon") === "on",
    startsAt: text("startsAt"),
    endsAt: text("endsAt"),
    active: formData.get("active") === "on",
    productIds: formData.getAll("productId").map(String),
    categoryIds: formData.getAll("categoryId").map(String),
  });
  if (!parsed.success) {
    return { error: offerIssue(parsed.error) } as const;
  }
  const built = offerData(parsed.data);
  if ("error" in built) {
    return { error: built.error } as const;
  }

  const productIds =
    parsed.data.scope === "PRODUCTS"
      ? [...new Set(parsed.data.productIds)]
      : [];
  const categoryIds =
    parsed.data.scope === "CATEGORIES"
      ? [...new Set(parsed.data.categoryIds)]
      : [];
  const [products, categories] = await Promise.all([
    prisma.product.count({ where: { id: { in: productIds } } }),
    prisma.category.count({ where: { id: { in: categoryIds } } }),
  ]);
  if (products !== productIds.length || categories !== categoryIds.length) {
    return { error: "Seçilen ürün ya da kategorilerden biri bulunamadı." };
  }

  const { amountKurus, minSubtotalKurus, ...rest } = built.data;
  return {
    data: {
      ...rest,
      amount: money(amountKurus),
      minSubtotal: money(minSubtotalKurus),
    },
    productIds,
    categoryIds,
  } as const;
}

export async function createOffer(
  _state: OfferFormState,
  formData: FormData,
): Promise<OfferFormState> {
  await requireAdmin();
  const result = await parse(formData);
  if ("error" in result) {
    return { error: result.error };
  }
  await prisma.offer.create({
    data: {
      ...result.data,
      products: {
        create: result.productIds.map((productId) => ({ productId })),
      },
      categories: {
        create: result.categoryIds.map((categoryId) => ({ categoryId })),
      },
    },
  });
  refreshOffers();
  done("teklif-eklendi");
}

export async function updateOffer(
  _state: OfferFormState,
  formData: FormData,
): Promise<OfferFormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const result = await parse(formData);
  if ("error" in result) {
    return { error: result.error };
  }
  const exists = await prisma.offer.count({ where: { id } });
  if (!exists) {
    return { error: "Kampanya bulunamadı." };
  }
  await prisma.$transaction([
    prisma.offerProduct.deleteMany({ where: { offerId: id } }),
    prisma.offerCategory.deleteMany({ where: { offerId: id } }),
    prisma.offer.update({
      where: { id },
      data: {
        ...result.data,
        products: {
          create: result.productIds.map((productId) => ({ productId })),
        },
        categories: {
          create: result.categoryIds.map((categoryId) => ({ categoryId })),
        },
      },
    }),
  ]);
  refreshOffers();
  done("teklif-guncellendi");
}

export async function setOfferActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  await prisma.offer.updateMany({ where: { id }, data: { active } });
  refreshOffers();
  done(active ? "teklif-acildi" : "teklif-durduruldu");
}

/** Copies a campaign as a paused draft, for a quick variation. */
export async function duplicateOffer(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const offer = await prisma.offer.findUnique({
    where: { id },
    include: {
      products: { select: { productId: true } },
      categories: { select: { categoryId: true } },
    },
  });
  if (!offer) {
    redirect("/admin/teklifler");
  }
  const { products, categories, ...fields } = offer;
  const copy = await prisma.offer.create({
    data: {
      name: fields.name ? `${fields.name} (kopya)`.slice(0, 60) : "",
      kind: fields.kind,
      scope: fields.scope,
      minQuantity: fields.minQuantity,
      rewardQuantity: fields.rewardQuantity,
      percent: fields.percent,
      amount: fields.amount,
      minSubtotal: fields.minSubtotal,
      maxApplications: fields.maxApplications,
      combinesWithCoupon: fields.combinesWithCoupon,
      startsAt: fields.startsAt,
      endsAt: fields.endsAt,
      active: false,
      products: { create: products },
      categories: { create: categories },
    },
    select: { id: true },
  });
  redirect(`/admin/teklifler/${copy.id}`);
}

export async function deleteOffer(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await prisma.offer.deleteMany({ where: { id } });
  refreshOffers();
  done("teklif-silindi");
}
