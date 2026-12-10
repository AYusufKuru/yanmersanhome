import Link from "next/link";
import { ProductPhotos } from "@/components/storefront/product-photos";
import { RatingSummary } from "@/components/storefront/rating-summary";
import { categoryLabel, type StoreProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";

export function ProductCard({
  product,
  showCategory = true,
  compact = false,
}: {
  product: StoreProduct;
  showCategory?: boolean;
  compact?: boolean;
}) {
  const compare =
    product.compareAtPrice !== null && product.compareAtPrice > product.price
      ? product.compareAtPrice
      : null;

  return (
    <article className={compact ? "min-w-0" : undefined}>
      <Link
        href={`/urun/${product.slug}`}
        className={compact ? "block min-w-0" : "block"}
      >
        <ProductPhotos
          images={
            product.images.length > 0
              ? product.images
              : product.image
                ? [{ url: product.image, alt: product.imageAlt }]
                : []
          }
          fallbackAlt={product.name}
          sizes={
            compact
              ? "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 33vw"
              : undefined
          }
        />
        {showCategory ? (
          <p className="mt-4 text-xs tracking-[0.16em] text-coffee uppercase">
            {categoryLabel(product.categoryName)}
          </p>
        ) : null}
        <h3
          className={`font-display text-espresso ${
            compact
              ? "line-clamp-2 text-sm leading-tight sm:text-xl sm:leading-snug"
              : "text-xl leading-snug"
          } ${showCategory ? "mt-1.5" : compact ? "mt-2 sm:mt-4" : "mt-4"}`}
        >
          {product.name}
        </h3>
        {/* An all-zero line reads as "nobody bought this": show it only
            once there is a review or a question. */}
        {product.reviewCount > 0 || product.questionCount > 0 ? (
          <div className={compact ? "mt-1 sm:mt-2" : "mt-2"}>
            <RatingSummary
              ratingAverage={product.ratingAverage}
              reviewCount={product.reviewCount}
              questionCount={product.questionCount}
              size={compact ? "xs" : "sm"}
            />
          </div>
        ) : null}
        <p
          className={`mt-1.5 flex flex-wrap items-baseline gap-x-2 ${
            compact ? "text-sm sm:text-base" : "text-base"
          }`}
        >
          {product.stock > 0 ? (
            <span className="text-espresso">{formatPrice(product.price)}</span>
          ) : (
            <>
              <span className="text-espresso/60">Stokta yok</span>
              <span className="text-sm text-coffee underline underline-offset-2">
                Gelince haber ver
              </span>
            </>
          )}
          {compare && product.stock > 0 ? (
            <span className="text-muted line-through">
              <span className="sr-only">Son 30 günün en düşük fiyatı: </span>
              {formatPrice(compare)}
            </span>
          ) : null}
        </p>
      </Link>
    </article>
  );
}

export function ProductGrid({
  products,
  showCategory = true,
}: {
  products: StoreProduct[];
  showCategory?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-3 lg:gap-y-14">
      {products.map((product) => (
        <ProductCard
          key={product.slug}
          product={product}
          showCategory={showCategory}
        />
      ))}
    </div>
  );
}
