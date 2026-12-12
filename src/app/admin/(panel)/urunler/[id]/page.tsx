import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, secondaryButton } from "@/components/admin/admin-ui";
import { notFound } from "next/navigation";
import {
  deleteProduct,
  saveProductVariants,
  updateProduct,
} from "@/app/admin/(panel)/urunler/actions";
import { VariantLinksForm } from "@/components/admin/variant-links-form";
import { ProductForm } from "@/components/admin/product-form";
import { moneyInput } from "@/lib/admin/labels";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Ürünü düzenle" };
export const instant = false;

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories, others] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.product.findMany({
      where: { id: { not: id } },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        sku: true,
        status: true,
        categoryId: true,
        variantGroup: true,
        variantLabel: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
        },
      },
    }),
  ]);
  if (!product) {
    notFound();
  }

  // Linked products first, then the same category, so the likely matches
  // are at the top of a long list.
  const inGroup = (group: string | null) =>
    product.variantGroup !== null && group === product.variantGroup;
  const rank = (other: (typeof others)[number]) =>
    inGroup(other.variantGroup)
      ? 0
      : other.categoryId === product.categoryId
        ? 1
        : 2;
  const variantOptions = [...others]
    .sort((a, b) => rank(a) - rank(b))
    .map((other) => ({
      id: other.id,
      name: other.name,
      sku: other.sku,
      image: other.images[0]?.url ?? null,
      label: other.variantLabel,
      active: other.status === "ACTIVE",
      linked: inGroup(other.variantGroup),
    }));

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8 sm:px-6">
      <PageHeader
        back={{ href: "/admin/urunler", label: "Ürünler" }}
        title={product.name}
        description={`Stok kodu ${product.sku}`}
        actions={
          product.status === "ACTIVE" ? (
            <Link
              href={`/urun/${product.slug}`}
              target="_blank"
              className={secondaryButton}
            >
              Mağazada gör
            </Link>
          ) : null
        }
      />
      <ProductForm
        key={product.updatedAt.getTime()}
        action={updateProduct.bind(null, product.id)}
        categories={categories}
        submitLabel="Değişiklikleri kaydet"
        purpose="edit"
        deleteAction={deleteProduct.bind(null, product.id)}
        values={{
          name: product.name,
          slug: product.slug,
          summary: product.summary,
          description: product.description,
          details: product.details,
          defaultWidth: String(product.defaultWidth || ""),
          defaultHeight: String(product.defaultHeight || ""),
          areaIncrease: moneyInput(product.areaIncrease),
          areaDecrease: moneyInput(product.areaDecrease),
          price: moneyInput(product.price),
          compareAtPrice: product.compareAtPrice
            ? moneyInput(product.compareAtPrice)
            : "",
          sku: product.sku,
          stock: product.stock,
          status: product.status,
          featured: product.featured,
          categoryId: product.categoryId,
          seoTitle: product.seoTitle ?? "",
          seoDescription: product.seoDescription ?? "",
          externalSource: product.externalSource ?? "",
          externalCarts: product.externalCarts?.toString() ?? "",
          externalWishlists: product.externalWishlists?.toString() ?? "",
          images: product.images.map((image) => ({
            id: image.id,
            url: image.url,
            alt: image.alt,
          })),
        }}
      />
      <VariantLinksForm
        key={product.id}
        action={saveProductVariants.bind(null, product.id)}
        label={product.variantLabel ?? ""}
        options={variantOptions}
      />
    </section>
  );
}
