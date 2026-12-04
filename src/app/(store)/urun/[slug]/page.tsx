import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/storefront/add-to-cart";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { ProductNotes } from "@/components/storefront/product-notes";
import { ProductSurface } from "@/components/storefront/product-surface";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { JsonLd } from "@/components/storefront/json-ld";
import {
  ProductFeedback,
  type ProductFact,
} from "@/components/storefront/product-feedback";
import { ProductGrid } from "@/components/storefront/product-grid";
import { StarRow } from "@/components/storefront/rating-summary";
import { SizePicker } from "@/components/storefront/size-picker";
import { ViewContent } from "@/components/storefront/track-events";
import { getCustomer } from "@/lib/account";
import { getAdmin } from "@/lib/auth";
import { categoryLabel, getActiveProduct } from "@/lib/catalog";
import { getProductConversation, ratingCounts } from "@/lib/feedback";
import { offerLabel, offersForProducts, recentBuyers } from "@/lib/offer";
import { wishlistHas } from "@/lib/wishlist";
import { formatLira } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export const instant = false;

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getActiveProduct(slug);
  if (!page) {
    return { title: "Ürün" };
  }
  const title = page.product.seoTitle || page.product.name;
  const description =
    page.product.seoDescription || page.product.summary || undefined;
  return {
    title,
    description,
    alternates: { canonical: `/urun/${slug}` },
    openGraph: {
      title,
      description,
      url: `/urun/${slug}`,
      images: page.product.image
        ? [{ url: page.product.image, alt: page.product.imageAlt }]
        : undefined,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [page, customer, admin] = await Promise.all([
    getActiveProduct(slug),
    getCustomer(),
    getAdmin(),
  ]);
  if (!page) {
    notFound();
  }

  const { product, related, sizes } = page;
  const [conversation, offers, buyers, saved, counts] = await Promise.all([
    getProductConversation(product.id, customer?.id ?? null),
    offersForProducts([product.id]),
    recentBuyers(product.id),
    wishlistHas(product.id),
    ratingCounts(product.id),
  ]);
  const offer = offers.get(product.id) ?? null;
  const compare =
    product.compareAtPrice !== null && product.compareAtPrice > product.price
      ? product.compareAtPrice
      : null;
  const facts: ProductFact[] = [
    ...product.details
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const colon = line.indexOf(":");
        if (colon === -1) {
          return { label: "Not", value: line };
        }
        return {
          label: line.slice(0, colon).trim(),
          value: line.slice(colon + 1).trim(),
        };
      })
      .filter((fact) => fact.label && fact.value),
    { label: "Bölüm", value: categoryLabel(product.categoryName) },
    { label: "Stok kodu", value: product.sku },
  ];
  const measurePattern =
    /ölçü|boyut|ebat|çap|yükseklik|genişlik|kalınlık|(?:^|\s)en(?:\s|:|$)|(?:^|\s)boy(?:\s|:|$)/i;
  const measures = facts.filter(
    (fact) => measurePattern.test(fact.label) || measurePattern.test(fact.value),
  );
  const features = facts.filter((fact) => !measures.includes(fact));
  const highlights = product.summary
    .split(/\n|•/)
    .map((line) => line.trim())
    .filter(Boolean);
  const discount =
    compare !== null
      ? Math.round((1 - product.price / compare) * 100)
      : 0;
  const score =
    product.ratingAverage !== null && product.reviewCount > 0
      ? product.ratingAverage.toLocaleString("tr-TR", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : null;
  const pageUrl = absoluteUrl(`/urun/${product.slug}`);
  const description = product.summary || product.description || product.name;

  return (
    <article className="mx-auto max-w-6xl px-3 py-4 text-[#3f2e27] sm:px-6 sm:py-8">
      <ProductSurface />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description,
          sku: product.sku,
          image: product.images.map((image) => absoluteUrl(image.url)),
          brand: { "@type": "Brand", name: "Yanmersanhome" },
          offers: {
            "@type": "Offer",
            priceCurrency: "TRY",
            price: product.price.toFixed(2),
            availability:
              product.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
            url: pageUrl,
          },
          ...(product.reviewCount > 0 && product.ratingAverage !== null
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: product.ratingAverage.toFixed(1),
                  reviewCount: product.reviewCount,
                  bestRating: 5,
                  worstRating: 1,
                },
              }
            : {}),
        }}
      />
      <JsonLd
        data={{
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
              name: product.categoryName,
              item: absoluteUrl(`/kategori/${product.categorySlug}`),
            },
            {
              "@type": "ListItem",
              position: 3,
              name: product.name,
              item: pageUrl,
            },
          ],
        }}
      />
      <ViewContent
        slug={product.slug}
        name={product.name}
        value={product.price}
      />
      <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,0.7fr)] items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,1fr)] lg:gap-12">
        <div className="lg:row-span-2">
          <ProductGallery
            images={product.images}
            name={product.name}
            wishlist={
              <WishlistButton slug={product.slug} saved={saved} variant="overlay" />
            }
          />
        </div>
        <div>
          {product.featured ? (
            <p className="inline-flex items-center gap-1 rounded-full bg-[#c6a15a] px-2 py-0.5 text-[10px] font-medium text-white lg:px-2.5 lg:py-1 lg:text-[11px]">
              <span aria-hidden>★</span> En Çok Satan
            </p>
          ) : null}
          <p className="mt-1.5 text-[10px] font-medium text-[#e07b2d] lg:mt-2 lg:text-xs">
            <span aria-hidden>🔥 </span>
            Son 24 saatte {buyers} kişi aldı
          </p>
          <h1 className="mt-1 text-[15px] leading-tight font-bold tracking-tight text-[#3f2e27] lg:mt-2 lg:text-[1.65rem]">
            {product.name}
          </h1>
          <div className="hidden lg:block">
            {highlights.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {highlights.map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-1.5 text-sm text-[#3f2e27]"
                  >
                    <span className="text-[#2f9d4a]" aria-hidden>
                      ✓
                    </span>
                    {line}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#3f2e27] lg:mt-2 lg:gap-2 lg:text-sm">
            <StarRow
              value={score ? (product.ratingAverage ?? 0) : 0}
              size="md"
              tone="gold"
            />
            {score ? (
              <a href="#degerlendirmeler" className="text-[#8a7b70] hover:text-[#3f2e27]">
                {score} ({product.reviewCount} Değerlendirme)
              </a>
            ) : (
              <a href="#degerlendirmeler" className="text-[#8a7b70] hover:text-[#3f2e27]">
                Henüz değerlendirme yok
              </a>
            )}
          </p>
          <p className="mt-3 flex flex-wrap items-end gap-2.5">
            {product.stock > 0 ? (
              <span className="text-xl leading-none font-bold tracking-tight text-[#3f2e27] lg:text-[2rem]">
                {formatLira(product.price)}
              </span>
            ) : (
              <span className="text-xl leading-none font-bold text-[#3f2e27]/40 lg:text-[2rem]">
                Stokta yok
              </span>
            )}
            {compare && product.stock > 0 ? (
              <span className="pb-0.5 text-xs text-[#b3a69c] line-through lg:text-base">
                {formatLira(compare)}
              </span>
            ) : null}
            {discount > 0 && product.stock > 0 ? (
              <span className="mb-0.5 rounded-full bg-[#3a2a22] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white lg:px-2 lg:py-1 lg:text-[11px]">
                %{discount} İNDİRİM
              </span>
            ) : null}
          </p>
          {offer ? (
            <p className="mt-3 inline-flex rounded-full bg-cream px-3 py-1.5 text-sm text-espresso">
              {offerLabel(offer)}
            </p>
          ) : null}
          <SizePicker sizes={sizes} formId={`satin-al-${product.slug}`} />
          <AddToCart
            slug={product.slug}
            stock={product.stock}
            price={product.price}
            saved={saved}
            formId={`satin-al-${product.slug}`}
          />
        </div>
        <div className="col-span-2 lg:col-span-1">
          {highlights.length > 0 ? (
            <ul className="mb-3 space-y-1 lg:hidden">
              {highlights.map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-1 text-[11px] leading-snug text-[#3f2e27]"
                >
                  <span className="text-[#2f9d4a]" aria-hidden>
                    ✓
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          ) : null}
          <ul className="mt-3 grid grid-cols-3 gap-1 text-center text-[9px] leading-snug text-[#3f2e27] lg:mt-5 lg:gap-2 lg:text-[11px]">
            <li className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 24 24" className="h-6 w-6 rounded-md border border-[#eadfd3] p-1 lg:h-8 lg:w-8 lg:rounded-lg lg:p-1.5" aria-hidden="true">
                <path
                  d="M4 8.2 12 4.5l8 3.7v8.2l-8 3.6-8-3.6z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <path
                  d="m8.6 12.1 2.1 2.1 4.2-4.4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
              Kırılmaya Karşı Garantili Paketleme
            </li>
            <li className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 24 24" className="h-6 w-6 rounded-md border border-[#eadfd3] p-1 lg:h-8 lg:w-8 lg:rounded-lg lg:p-1.5" aria-hidden="true">
                <rect
                  x="6"
                  y="10"
                  width="12"
                  height="9"
                  rx="1.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <path
                  d="M8.5 10V8a3.5 3.5 0 0 1 7 0v2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
              </svg>
              256-Bit Güvenli Ödeme
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/payments/logo-band-colored.svg"
                alt="Visa, Mastercard ve Troy"
                className="h-3 w-auto lg:h-4"
              />
            </li>
            <li className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 24 24" className="h-6 w-6 rounded-md border border-[#eadfd3] p-1 lg:h-8 lg:w-8 lg:rounded-lg lg:p-1.5" aria-hidden="true">
                <path
                  d="M12 4.5a7.5 7.5 0 1 1-4.6 13.4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <path
                  d="M7 12.5 4.5 15 7 17.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              14 Gün Koşulsuz İade
            </li>
          </ul>
          <ProductNotes
            measures={measures}
            features={features}
            description={product.description}
          />
        </div>
      </div>
      <ProductFeedback
        slug={product.slug}
        signedIn={customer !== null}
        isAdmin={admin !== null}
        ownReview={conversation.ownReview}
        reviews={conversation.reviews}
        questions={conversation.questions}
        reviewCount={product.reviewCount}
        questionCount={product.questionCount}
        ratingAverage={product.ratingAverage}
        counts={counts}
        image={product.image}
      />
      {related.length > 0 ? (
        <section className="mt-14 border-t border-line pt-10">
          <h2 className="text-2xl font-semibold text-espresso">Aynı bölümden</h2>
          <div className="mt-8">
            <ProductGrid products={related} />
          </div>
        </section>
      ) : null}
    </article>
  );
}
