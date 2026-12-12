import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/admin-ui";
import { createProduct } from "@/app/admin/(panel)/urunler/actions";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Yeni ürün" };
export const instant = false;

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8 sm:px-6">
      <PageHeader
        back={{ href: "/admin/urunler", label: "Ürünler" }}
        title="Yeni ürün"
        description="Bilgileri doldurun, görselleri ekleyip mağazadaki sırasını ayarlayın."
      />
      <ProductForm
        action={createProduct}
        categories={categories}
        submitLabel="Ürünü kaydet"
        purpose="create"
        values={{
          name: "",
          slug: "",
          summary: "",
          description: "",
          details: "",
          defaultWidth: "",
          defaultHeight: "",
          areaIncrease: "0,00",
          areaDecrease: "0,00",
          price: "",
          compareAtPrice: "",
          sku: "",
          stock: 0,
          status: "ACTIVE",
          featured: false,
          categoryId: "",
          seoTitle: "",
          seoDescription: "",
          externalSource: "",
          externalCarts: "",
          externalWishlists: "",
          images: [],
        }}
      />
    </section>
  );
}
