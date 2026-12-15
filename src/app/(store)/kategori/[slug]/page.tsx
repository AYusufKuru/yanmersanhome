import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/storefront/product-grid";
import { JsonLd } from "@/components/storefront/json-ld";
import { getStoreCategory, type StoreProduct } from "@/lib/catalog";
import {
  buildDescription,
  categorySeoDefaults,
  clipDescription,
  pageMetadata,
  withoutBrand,
} from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sirala?: string | string[] }>;
};

const sortOptions = [
  { value: "", label: "Önerilen" },
  { value: "fiyat-artan", label: "Fiyat (artan)" },
  { value: "fiyat-azalan", label: "Fiyat (azalan)" },
  { value: "ad", label: "Ada göre" },
] as const;

function sortProducts(products: StoreProduct[], sort: string) {
  const inStock = (product: StoreProduct) => Number(product.stock > 0);
  const sorted = [...products];
  if (sort === "fiyat-artan" || sort === "fiyat-azalan") {
    const direction = sort === "fiyat-artan" ? 1 : -1;
    // Sold-out items stay at the end whatever the order.
    sorted.sort(
      (left, right) =>
        inStock(right) - inStock(left) ||
        direction * (left.price - right.price),
    );
  } else if (sort === "ad") {
    sorted.sort(
      (left, right) =>
        inStock(right) - inStock(left) ||
        left.name.localeCompare(right.name, "tr"),
    );
  }
  return sorted;
}

export const instant = false;

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getStoreCategory(slug);
  if (!page) {
    return {
      title: "Sayfa bulunamadı",
      robots: { index: false, follow: true },
    };
  }
  const { category, products } = page;
  const cover = products.find((product) => product.image);
  const seoDefault = categorySeoDefaults[slug];
  return pageMetadata({
    title: withoutBrand(
      category.seoTitle || seoDefault?.title || category.name,
    ),
    description: category.seoDescription
      ? clipDescription(category.seoDescription)
      : seoDefault
        ? seoDefault.description
        : buildDescription([
            category.description,
            `Yanmersanhome ${category.name} koleksiyonu: ${products.length} ürün, KDV dahil fiyatlarla.`,
            products
              .slice(0, 3)
              .map((product) => product.name)
              .join(", "),
          ]),
    path: `/kategori/${slug}`,
    image: cover?.image
      ? { url: cover.image, alt: cover.imageAlt || cover.name }
      : null,
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const page = await getStoreCategory(slug);
  if (!page) {
    notFound();
  }
  const raw = (await searchParams).sirala;
  const requested = Array.isArray(raw) ? raw[0] : raw;
  const sort =
    sortOptions.find((option) => option.value === requested)?.value ?? "";
  const products = sortProducts(page.products, sort);
  const seoDefault = categorySeoDefaults[slug];

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Ana sayfa",
                item: absoluteUrl("/"),
              },
              {
                "@type": "ListItem",
                position: 2,
                name: page.category.name,
                item: absoluteUrl(`/kategori/${page.category.slug}`),
              },
            ],
          },
          ...(page.products.length > 0
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "CollectionPage",
                  name: page.category.name,
                  url: absoluteUrl(`/kategori/${page.category.slug}`),
                  inLanguage: "tr-TR",
                  mainEntity: {
                    "@type": "ItemList",
                    itemListElement: page.products.map((product, index) => ({
                      "@type": "ListItem",
                      position: index + 1,
                      url: absoluteUrl(`/urun/${product.slug}`),
                      name: product.name,
                    })),
                  },
                },
              ]
            : []),
        ]}
      />
      <div className="surface-panel rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
        <nav aria-label="Konum" className="text-sm text-espresso/75">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-espresso hover:underline">
                Ana sayfa
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" className="text-espresso">
              {page.category.name}
            </li>
          </ol>
        </nav>
        <h1 className="font-display mt-4 text-4xl text-espresso sm:text-5xl">
          {seoDefault?.heading ?? page.category.name}
        </h1>
        {seoDefault?.intro || page.category.description ? (
          <p className="mt-4 max-w-lg text-lg leading-8 text-espresso/80">
            {seoDefault?.intro ?? page.category.description}
          </p>
        ) : null}
        {products.length > 0 ? (
          <>
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-y border-line py-3 text-sm">
              <p className="text-espresso/80">{products.length} ürün</p>
              <nav aria-label="Sıralama" className="flex flex-wrap gap-1.5">
                {sortOptions.map((option) => (
                  <Link
                    key={option.value}
                    href={
                      option.value
                        ? `/kategori/${page.category.slug}?sirala=${option.value}`
                        : `/kategori/${page.category.slug}`
                    }
                    scroll={false}
                    aria-current={sort === option.value ? "true" : undefined}
                    className="rounded-full border border-line bg-card px-3 py-1.5 text-espresso/80 hover:border-espresso aria-[current]:border-espresso aria-[current]:bg-espresso aria-[current]:text-background"
                  >
                    {option.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="mt-8">
              <ProductGrid products={products} showCategory={false} />
            </div>
          </>
        ) : (
          <p className="mt-12 text-lg text-espresso/80">
            Bu bölümde henüz yayındaki ürün yok.
          </p>
        )}
      </div>
    </section>
  );
}
