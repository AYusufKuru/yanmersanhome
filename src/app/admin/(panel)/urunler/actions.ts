"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import {
  emptyToNull,
  firstIssue,
  productSchema,
  variantLinksSchema,
} from "@/lib/admin/schema";
import { planVariantGroup } from "@/lib/admin/variant-group";
import { removeStoredImages, saveUpload } from "@/lib/admin/images";
import { planImages } from "@/lib/admin/product-images";
import { isUniqueConflict } from "@/lib/admin/labels";
import { prisma } from "@/lib/db";
import { notifyStockAlerts } from "@/lib/stock-alert";
import { slugify } from "@/lib/slug";

export type FormState = { error?: string };

function readProduct(formData: FormData) {
  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    summary: formData.get("summary"),
    description: formData.get("description"),
    details: formData.get("details"),
    price: formData.get("price"),
    compareAtPrice: formData.get("compareAtPrice") ?? "",
    defaultWidth: formData.get("defaultWidth"),
    defaultHeight: formData.get("defaultHeight"),
    areaIncrease: formData.get("areaIncrease"),
    areaDecrease: formData.get("areaDecrease"),
    sku: formData.get("sku"),
    stock: formData.get("stock"),
    status: formData.get("status"),
    featured: formData.get("featured") === "on",
    categoryId: formData.get("categoryId"),
    seoTitle: formData.get("seoTitle"),
    seoDescription: formData.get("seoDescription"),
    externalSource: formData.get("externalSource") ?? "",
    externalCarts: formData.get("externalCarts"),
    externalWishlists: formData.get("externalWishlists"),
  });
  if (!parsed.success) {
    return { error: firstIssue(parsed.error) };
  }

  const slug = parsed.data.slug || slugify(parsed.data.name);
  if (!slug) {
    return { error: "Kısa adres üretilemedi." };
  }
  return { data: { ...parsed.data, slug } };
}

/** Files the editor uploaded for this save; removed again if saving fails. */
function freshUploads(formData: FormData) {
  return formData
    .getAll("uploadedUrl")
    .map((value) => String(value))
    .filter((url) => url.startsWith("/uploads/"));
}

export async function storeAdminImage(
  formData: FormData,
): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Görsel seçilmedi." };
  }
  const saved = await saveUpload(file);
  if ("error" in saved) {
    return saved;
  }
  return { url: saved.url };
}

export async function discardAdminImages(urls: string[]) {
  await requireAdmin();
  await removeStoredImages(urls.filter((url) => url.startsWith("/uploads/")));
}

export async function createProduct(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = readProduct(formData);
  if ("error" in parsed) {
    return parsed;
  }

  const category = await prisma.category.findUnique({
    where: { id: parsed.data.categoryId },
    select: { id: true },
  });
  if (!category) {
    return { error: "Kategori bulunamadı." };
  }

  const uploads = freshUploads(formData);
  const images = planImages(String(formData.get("imageList") ?? ""), new Set());
  if ("error" in images) {
    await removeStoredImages(uploads);
    return images;
  }

  try {
    await prisma.product.create({
      data: {
        name: parsed.data.name,
        slug: parsed.data.slug,
        summary: parsed.data.summary,
        description: parsed.data.description,
        details: parsed.data.details,
        price: parsed.data.price,
        // Typed-in pre-discount price; when empty the 30-day history is used.
        compareAtPrice: parsed.data.compareAtPrice,
        priceHistory: { create: { price: parsed.data.price } },
        sku: parsed.data.sku,
        stock: parsed.data.stock,
        defaultWidth: parsed.data.defaultWidth,
        defaultHeight: parsed.data.defaultHeight,
        areaIncrease: parsed.data.areaIncrease,
        areaDecrease: parsed.data.areaDecrease,
        status: parsed.data.status,
        featured: parsed.data.featured,
        categoryId: parsed.data.categoryId,
        seoTitle: emptyToNull(parsed.data.seoTitle),
        seoDescription: emptyToNull(parsed.data.seoDescription),
        externalSource: parsed.data.externalSource,
        externalCarts: parsed.data.externalCarts,
        externalWishlists: parsed.data.externalWishlists,
        images: { create: images.plan.add },
      },
    });
  } catch (error) {
    unstable_rethrow(error);
    await removeStoredImages(uploads);
    if (isUniqueConflict(error)) {
      return { error: "Bu kısa adres veya stok kodu kullanılıyor." };
    }
    console.error("Ürün kaydedilemedi.");
    return { error: "Ürün kaydedilemedi." };
  }

  revalidatePath("/admin/urunler");
  revalidatePath("/", "layout");
  redirect(`/admin/urunler?bildirim=eklendi&iz=${crypto.randomUUID()}`);
}

export async function updateProduct(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();
  const parsed = readProduct(formData);
  if ("error" in parsed) {
    return parsed;
  }

  const current = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      stock: true,
      images: { select: { id: true, url: true } },
    },
  });
  if (!current) {
    return { error: "Ürün bulunamadı." };
  }

  const category = await prisma.category.findUnique({
    where: { id: parsed.data.categoryId },
    select: { id: true },
  });
  if (!category) {
    return { error: "Kategori bulunamadı." };
  }

  const uploads = freshUploads(formData);
  const images = planImages(
    String(formData.get("imageList") ?? ""),
    new Set(current.images.map((image) => image.id)),
  );
  if ("error" in images) {
    await removeStoredImages(uploads);
    return images;
  }
  const keptIds = new Set(images.plan.keep.map((image) => image.id));
  const stillUsed = new Set(images.plan.add.map((image) => image.url));
  const removed = current.images.filter(
    (image) => !keptIds.has(image.id) && !stillUsed.has(image.url),
  );

  try {
    const before = await prisma.product.findUnique({
      where: { id },
      select: { price: true },
    });
    const priceChanged =
      !before || Number(before.price) !== Number(parsed.data.price);
    await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({
        where: { productId: id, id: { notIn: [...keptIds] } },
      });
      for (const image of images.plan.keep) {
        await tx.productImage.update({
          where: { id: image.id },
          data: { alt: image.alt, sortOrder: image.sortOrder },
        });
      }
      await tx.product.update({
        where: { id },
        data: {
          name: parsed.data.name,
          slug: parsed.data.slug,
          summary: parsed.data.summary,
          description: parsed.data.description,
          details: parsed.data.details,
          price: parsed.data.price,
          compareAtPrice: parsed.data.compareAtPrice,
          ...(priceChanged
            ? { priceHistory: { create: { price: parsed.data.price } } }
            : {}),
          sku: parsed.data.sku,
          stock: parsed.data.stock,
          defaultWidth: parsed.data.defaultWidth,
          defaultHeight: parsed.data.defaultHeight,
          areaIncrease: parsed.data.areaIncrease,
          areaDecrease: parsed.data.areaDecrease,
          status: parsed.data.status,
          featured: parsed.data.featured,
          categoryId: parsed.data.categoryId,
          seoTitle: emptyToNull(parsed.data.seoTitle),
          seoDescription: emptyToNull(parsed.data.seoDescription),
          externalSource: parsed.data.externalSource,
          externalCarts: parsed.data.externalCarts,
          externalWishlists: parsed.data.externalWishlists,
          images: { create: images.plan.add },
          sizes: { deleteMany: {} },
        },
      });
    });
    await removeStoredImages(removed.map((image) => image.url));
  } catch (error) {
    unstable_rethrow(error);
    await removeStoredImages(uploads);
    if (isUniqueConflict(error)) {
      return { error: "Bu kısa adres veya stok kodu kullanılıyor." };
    }
    console.error("Ürün güncellenemedi.");
    return { error: "Ürün güncellenemedi." };
  }

  if (current.stock < 1 && parsed.data.stock > 0) {
    // Back in stock: mail everyone who asked on the product page.
    await notifyStockAlerts(id);
  }

  revalidatePath("/admin/urunler");
  revalidatePath("/", "layout");
  redirect(
    `/admin/urunler/${id}?bildirim=guncellendi&iz=${crypto.randomUUID()}`,
  );
}

export async function deleteProduct(id: string): Promise<FormState> {
  await requireAdmin();
  const product = await prisma.product.findUnique({
    where: { id },
    select: { images: { select: { url: true } } },
  });
  if (!product) {
    return { error: "Ürün bulunamadı." };
  }

  try {
    await prisma.product.delete({ where: { id } });
    await removeStoredImages(product.images.map((image) => image.url));
  } catch (error) {
    unstable_rethrow(error);
    console.error("Ürün silinemedi.");
    return { error: "Ürün silinemedi." };
  }

  revalidatePath("/admin/urunler");
  revalidatePath("/", "layout");
  redirect(`/admin/urunler?bildirim=silindi&iz=${crypto.randomUUID()}`);
}

export type VariantState = { error?: string; savedAt?: number };

/** Saves which products are shown as this product's variants. */
export async function saveProductVariants(
  id: string,
  _state: VariantState,
  formData: FormData,
): Promise<VariantState> {
  await requireAdmin();
  const parsed = variantLinksSchema.safeParse({
    label: formData.get("variantLabel") ?? "",
    linked: formData.getAll("linked"),
  });
  if (!parsed.success) {
    return { error: firstIssue(parsed.error) };
  }

  const [self, linked] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      select: { id: true, variantGroup: true },
    }),
    prisma.product.findMany({
      where: { id: { in: parsed.data.linked } },
      select: { id: true, variantGroup: true },
    }),
  ]);
  if (!self) {
    return { error: "Ürün bulunamadı." };
  }
  const plan = planVariantGroup({
    selfId: self.id,
    selfGroup: self.variantGroup,
    linked: linked.map((row) => ({ id: row.id, group: row.variantGroup })),
    newId: () => crypto.randomUUID(),
  });

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          variantLabel: emptyToNull(parsed.data.label),
          ...(plan.group ? {} : { variantGroup: null }),
        },
      });
      if (plan.group) {
        await tx.product.updateMany({
          where: { id: { in: plan.members } },
          data: { variantGroup: plan.group },
        });
        await tx.product.updateMany({
          where: { variantGroup: plan.group, id: { notIn: plan.members } },
          data: { variantGroup: null },
        });
      }
    });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Varyantlar kaydedilemedi.");
    return { error: "Varyantlar kaydedilemedi." };
  }

  revalidatePath("/admin/urunler");
  revalidatePath("/", "layout");
  return { savedAt: Date.now() };
}
