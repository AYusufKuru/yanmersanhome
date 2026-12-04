"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { offerIssue, offerSchema } from "@/lib/admin/offer-schema";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type OfferFormState = { error?: string };

function refreshOffers() {
  revalidatePath("/", "layout");
}

async function conflictingProducts(productIds: string[]) {
  const rows = await prisma.offerProduct.findMany({
    where: { productId: { in: productIds }, offer: { active: true } },
    select: { product: { select: { name: true } } },
  });
  return rows.map((row) => row.product.name);
}

export async function createOffer(
  _state: OfferFormState,
  formData: FormData,
): Promise<OfferFormState> {
  await requireAdmin();
  const parsed = offerSchema.safeParse({
    minQuantity: formData.get("minQuantity"),
    percent: formData.get("percent"),
    productIds: formData.getAll("productId"),
    active: formData.get("active") === "on",
  });
  if (!parsed.success) {
    return { error: offerIssue(parsed.error) };
  }

  const productIds = [...new Set(parsed.data.productIds)];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true },
  });
  if (products.length !== productIds.length) {
    return { error: "Seçilen ürünlerden biri bulunamadı." };
  }

  if (parsed.data.active) {
    const names = await conflictingProducts(productIds);
    if (names.length > 0) {
      return {
        error: `${names[0]} için zaten aktif bir teklif var.`,
      };
    }
  }

  await prisma.offer.create({
    data: {
      minQuantity: parsed.data.minQuantity,
      percent: parsed.data.percent,
      active: parsed.data.active,
      products: {
        create: productIds.map((productId) => ({ productId })),
      },
    },
  });
  refreshOffers();
  redirect("/admin/teklifler");
}

export async function setOfferActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  const offer = await prisma.offer.findUnique({
    where: { id },
    select: { products: { select: { productId: true } } },
  });
  if (!offer) {
    redirect("/admin/teklifler");
  }
  if (active) {
    const names = await conflictingProducts(
      offer.products.map((product) => product.productId),
    );
    if (names.length > 0) {
      redirect("/admin/teklifler?hata=cakisma");
    }
  }
  await prisma.offer.update({ where: { id }, data: { active } });
  refreshOffers();
  redirect("/admin/teklifler");
}

export async function deleteOffer(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await prisma.offer.deleteMany({ where: { id } });
  refreshOffers();
  redirect("/admin/teklifler");
}
