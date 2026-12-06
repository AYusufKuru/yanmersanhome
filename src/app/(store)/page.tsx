import type { Metadata } from "next";
import { Assurance } from "@/components/storefront/assurance";
import {
  CollectionRail,
  type RailProduct,
} from "@/components/storefront/collection-rail";
import { HeroSlider } from "@/components/storefront/hero-slider";
import { categoryLabel, heroSlides, homeCategoryRows } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { savedProductIds } from "@/lib/wishlist";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

export const instant = false;

export default async function Home() {
  const [rows, slides, saved] = await Promise.all([
    homeCategoryRows(),
    heroSlides(),
    savedProductIds(),
  ]);

  return (
    <>
      {slides.length > 0 ? <HeroSlider slides={slides} /> : null}
      <Assurance />
      <div className="mx-auto flex w-full max-w-[90rem] flex-1 flex-col px-2 sm:px-3">
        <section className="surface-panel flex-1 overflow-hidden pb-12 sm:pb-16">
          {rows.length > 0 ? (
            <div className="space-y-16 sm:space-y-20">
              {rows.map((row) => (
                <CollectionRail
                  key={row.slug}
                  slug={row.slug}
                  name={row.name}
                  headline={`${categoryLabel(row.name)} koleksiyonunu keşfet`}
                  products={row.products.map(
                    (product): RailProduct => ({
                      slug: product.slug,
                      name: product.name,
                      price: product.price,
                      priceLabel: formatPrice(product.price),
                      compareLabel:
                        product.compareAtPrice !== null &&
                        product.compareAtPrice > product.price
                          ? formatPrice(product.compareAtPrice)
                          : null,
                      stock: product.stock,
                      imageAlt: product.imageAlt,
                      images: product.images,
                      ratingAverage: product.ratingAverage,
                      reviewCount: product.reviewCount,
                      questionCount: product.questionCount,
                      saved: saved.has(product.id),
                    }),
                  )}
                />
              ))}
            </div>
          ) : (
            <p className="px-4 py-10 text-lg text-espresso/80 sm:px-10">
              Yayındaki ürünler burada görünecek.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
