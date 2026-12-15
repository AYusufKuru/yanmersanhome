import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackButton } from "@/components/storefront/back-button";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { ProductNotes } from "@/components/storefront/product-notes";
import { isPersonalised } from "@/lib/personalised";
import { ProductSurface } from "@/components/storefront/product-surface";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { JsonLd } from "@/components/storefront/json-ld";
import {
  ProductFeedback,
  ReviewSummary,
  type ProductFact,
} from "@/components/storefront/product-feedback";
import { ProductGrid } from "@/components/storefront/product-grid";
import { StarRow } from "@/components/storefront/rating-summary";
import { SizePicker } from "@/components/storefront/size-picker";
import { VariantPicker } from "@/components/storefront/variant-picker";
import { StockAlertForm } from "@/components/storefront/stock-alert-form";
import { ViewContent } from "@/components/storefront/track-events";
import { getCustomer } from "@/lib/account";
import { getCartView } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { getSellerProfile } from "@/lib/legal-identity";
import { getAdmin } from "@/lib/auth";
import { categoryLabel, getActiveProduct } from "@/lib/catalog";
import {
  buildDescription,
  clipDescription,
  pageMetadata,
  productSeoDefaults,
  withoutBrand,
} from "@/lib/seo";
import {
  getProductConversation,
  memberRating,
  ratingCounts,
} from "@/lib/feedback";
import {
  offerLabelsForProduct,
  productDemand,
  recentBuyers,
} from "@/lib/offer";
import { wishlistHas } from "@/lib/wishlist";
import { activeProvider, localPreview } from "@/lib/payments/providers";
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
    return {
      title: "Sayfa bulunamadı",
      robots: { index: false, follow: true },
    };
  }
  const { product } = page;
  const seoDefault = productSeoDefaults[slug];
  return pageMetadata({
    title: withoutBrand(seoDefault?.title || product.seoTitle || product.name),
    description: seoDefault
      ? clipDescription(seoDefault.description)
      : product.seoDescription
        ? clipDescription(product.seoDescription)
        : buildDescription([
            product.summary,
            product.description,
            `${product.name}, KDV dahil fiyatıyla Yanmersanhome'da.`,
          ]),
    path: `/urun/${slug}`,
    image: product.image
      ? { url: product.image, alt: product.imageAlt || product.name }
      : null,
  });
}

function count(value: number) {
  return value.toLocaleString("tr-TR");
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  // Test payments are not purchases: no "bought in 24h" line while mock.
  const liveProvider = activeProvider() !== "mock" || localPreview();
  const [page, customer, admin] = await Promise.all([
    getActiveProduct(slug),
    getCustomer(),
    getAdmin(),
  ]);
  if (!page) {
    notFound();
  }

  const { product, categoryId, related, sizing, variants } = page;
  const [conversation, offers, buyers, saved, counts, seller, cart, members] =
    await Promise.all([
      getProductConversation(product.id, customer?.id ?? null),
      offerLabelsForProduct({ id: product.id, categoryId }),
      recentBuyers(product.id),
      wishlistHas(product.id),
      ratingCounts(product.id),
      getSellerProfile(),
      getCartView(),
      memberRating(product.id),
    ]);
  // Other shoppers only: the visitor's own cart or wishlist is not "demand".
  const demand = await productDemand(product.id, {
    inCart: cart.lines.some((line) => line.productId === product.id),
    inWishlist: saved,
  });
  const externalWishlists = product.external?.wishlists ?? 0;
  const externalCarts = product.external?.carts ?? 0;
  // Same rule as checkout: the threshold applies after discounts.
  const spentAfter = Math.max(cart.subtotal - cart.discount, 0) + product.price;
  const shippingNote =
    product.stock < 1 || seller.shippingFee <= 0 || !seller.freeShippingLimit
      ? null
      : spentAfter >= seller.freeShippingLimit
        ? "Bu ürünle siparişinizde kargo ücretsiz."
        : `${formatPrice(seller.freeShippingLimit)} üzeri kargo ücretsiz · bu ürünle birlikte ${formatPrice(seller.freeShippingLimit - spentAfter)} kaldı.`;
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
    (fact) =>
      measurePattern.test(fact.label) || measurePattern.test(fact.value),
  );
  const features = facts.filter((fact) => !measures.includes(fact));
  const highlights = product.summary
    .split(/\n|•/)
    .map((line) => line.trim())
    .filter(Boolean);
  const score =
    product.ratingAverage !== null && product.reviewCount > 0
      ? product.ratingAverage.toLocaleString("tr-TR", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : null;
  const pageUrl = absoluteUrl(`/urun/${product.slug}`);
  // Structured data only from what the store has entered and the sales
  // terms say: shipping from site settings, 14-day free return for ready
  // products, no return for personalised ones.
  const shippingRate =
    seller.shippingFee > 0
      ? seller.freeShippingLimit && product.price >= seller.freeShippingLimit
        ? 0
        : seller.shippingFee
      : null;
  const shippingDetails =
    shippingRate === null
      ? {}
      : {
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: {
              "@type": "MonetaryAmount",
              value: shippingRate.toFixed(2),
              currency: "TRY",
            },
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: "TR",
            },
          },
        };
  const returnPolicy = isPersonalised(product.name, product.slug)
    ? {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "TR",
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
      }
    : {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "TR",
        returnPolicyCategory:
          "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 14,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      };
  const description = product.summary || product.description || product.name;
  // Engagement trays point to their landing page (/nisan-tepsisi).
  const isEngagementTray =
    product.name.toLocaleLowerCase("tr").includes("nişan") ||
    product.slug.includes("nisan");
  // The green-tick summary and the long description are often the same
  // text; show it once.
  const sameText = (left: string, right: string) =>
    left.replace(/\s+/g, " ").trim().toLocaleLowerCase("tr") ===
    right.replace(/\s+/g, " ").trim().toLocaleLowerCase("tr");
  const longDescription =
    sameText(product.summary, product.description) ||
    highlights.some((line) => sameText(line, product.description))
      ? ""
      : product.description;

  return (
    <article className="mx-auto w-full max-w-6xl px-3 py-4 text-[#3f2e27] sm:px-6 sm:py-8">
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
            ...shippingDetails,
            hasMerchantReturnPolicy: returnPolicy,
          },
          // Members' reviews only: Google disallows marking up reviews
          // copied in from other sites.
          ...(members
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: members.average.toFixed(1),
                  reviewCount: members.count,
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
      <div className="mb-4">
        <BackButton fallback={`/kategori/${product.categorySlug}`} />
      </div>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,1fr)] lg:gap-12">
        <div className="lg:row-span-2">
          <ProductGallery
            images={product.images}
            name={product.name}
            wishlist={
              <WishlistButton
                slug={product.slug}
                saved={saved}
                variant="overlay"
              />
            }
          />
          {product.reviewCount > 0 ? (
            // Desktop only: fills the empty space under the gallery. Phones
            // see the same summary at the top of the reviews section.
            <div className="mt-10 hidden max-w-lg lg:block">
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-xl font-bold text-[#3f2e27]">
                  Müşteri Yorumları
                </p>
                <a
                  href="#degerlendirmeler"
                  className="text-sm text-[#8a7b70] hover:text-[#3f2e27]"
                >
                  Yorumları gör ↓
                </a>
              </div>
              <ReviewSummary
                reviewCount={product.reviewCount}
                ratingAverage={product.ratingAverage}
                counts={counts}
                className="mt-4"
              />
            </div>
          ) : null}
        </div>
        <div>
          {product.featured ? (
            <p className="inline-flex items-center gap-1 rounded-full bg-[#8c6239] px-2.5 py-1 text-xs font-medium text-white lg:py-1 lg:text-[11px]">
              <span aria-hidden>★</span> Öne Çıkan
            </p>
          ) : null}
          {liveProvider && buyers > 0 ? (
            <p className="mt-2 text-xs font-medium text-[#e07b2d] lg:mt-2">
              <span aria-hidden>🔥 </span>
              Son 24 saatte {buyers} kişi aldı
            </p>
          ) : null}
          <h1 className="font-display mt-2 text-2xl leading-tight text-[#3f2e27] lg:mt-2 lg:text-[2.1rem]">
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
          {score ||
          demand.wishlists > 0 ||
          demand.carts > 0 ||
          externalWishlists > 0 ||
          externalCarts > 0 ? (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#3f2e27] lg:mt-2">
              {/* Empty stars read as "nobody bought this": only real reviews. */}
              {score ? (
                <>
                  <StarRow
                    value={product.ratingAverage ?? 0}
                    size="md"
                    tone="gold"
                  />
                  <a
                    href="#degerlendirmeler"
                    className="text-[#6f6259] hover:text-[#3f2e27]"
                  >
                    {score} ({product.reviewCount} Değerlendirme)
                  </a>
                </>
              ) : null}
              {demand.wishlists > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3e6d6] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[#5c4336]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 text-[#8c6239]"
                    aria-hidden
                  >
                    <path
                      d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"
                      fill="currentColor"
                    />
                  </svg>
                  {demand.wishlists} kişinin favorisinde
                </span>
              ) : null}
              {demand.carts > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3e6d6] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[#5c4336]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 text-[#8c6239]"
                    aria-hidden
                  >
                    <path
                      d="M6 8h12l-1 12H7L6 8zm3 0a3 3 0 0 1 6 0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {demand.carts} kişinin sepetinde
                </span>
              ) : null}
              {/* Copied from another platform: always named, never merged. */}
              {product.external && externalWishlists > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3e6d6] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[#5c4336]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 text-[#8c6239]"
                    aria-hidden
                  >
                    <path
                      d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"
                      fill="currentColor"
                    />
                  </svg>
                  {count(externalWishlists)} kişinin favorisinde (
                  {product.external.source})
                </span>
              ) : null}
              {product.external && externalCarts > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3e6d6] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[#5c4336]">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 text-[#8c6239]"
                    aria-hidden
                  >
                    <path
                      d="M6 8h12l-1 12H7L6 8zm3 0a3 3 0 0 1 6 0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {count(externalCarts)} kişinin sepetinde (
                  {product.external.source})
                </span>
              ) : null}
            </p>
          ) : null}
          {variants.length > 0 ? (
            <VariantPicker current={product.slug} variants={variants} />
          ) : null}
          <SizePicker
            formId={`satin-al-${product.slug}`}
            slug={product.slug}
            stock={product.stock}
            price={product.price}
            compare={compare}
            offerLabels={offers}
            defaultWidth={sizing.defaultWidth}
            defaultHeight={sizing.defaultHeight}
            areaIncrease={sizing.areaIncrease}
            areaDecrease={sizing.areaDecrease}
            shippingNote={shippingNote}
          />
          {product.stock < 1 ? (
            <StockAlertForm slug={product.slug} email={customer?.email} />
          ) : null}
        </div>
        <div className="lg:col-span-1">
          {highlights.length > 0 ? (
            <ul className="mb-3 space-y-1 lg:hidden">
              {highlights.map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-1.5 text-sm leading-snug text-[#3f2e27]"
                >
                  <span className="text-[#2f9d4a]" aria-hidden>
                    ✓
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          ) : null}
          <ProductNotes
            measures={measures}
            features={features}
            description={longDescription}
            personalised={isPersonalised(product.name, product.slug)}
          />
          {isEngagementTray ? (
            <p className="mt-4 text-sm text-[#3f2e27]">
              Diğer modellere bakın:{" "}
              <Link href="/nisan-tepsisi" className="text-coffee underline">
                tüm nişan tepsisi ve söz tepsisi modelleri
              </Link>
            </p>
          ) : null}
          <ul
            className={`mt-5 grid grid-cols-2 gap-3 text-center text-[11px] leading-snug text-[#3f2e27] lg:mt-6 lg:gap-4`}
          >
            <li className="flex flex-col items-center gap-2">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#f3e6d6] text-[#8c6239] shadow-[inset_0_0_0_1px_rgb(140_98_57/0.16)] lg:h-14 lg:w-14">
                <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
                  <path
                    d="M4 8.2 12 4.5l8 3.7v8.2l-8 3.6-8-3.6z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <path
                    d="m8.4 12.2 2.2 2.2 4.6-4.8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Kırılmaya Karşı Özenli Paketleme
            </li>
            <li className="flex flex-col items-center gap-2">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#f3e6d6] text-[#8c6239] shadow-[inset_0_0_0_1px_rgb(140_98_57/0.16)] lg:h-14 lg:w-14">
                <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
                  <rect
                    x="5.5"
                    y="10"
                    width="13"
                    height="9"
                    rx="2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M8.5 10V8.2a3.5 3.5 0 0 1 7 0V10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              SSL Korumalı Ödeme Sayfası
            </li>
          </ul>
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
      />
      {related.length > 0 ? (
        <section className="mt-14 border-t border-line pt-10">
          <h2 className="text-2xl font-semibold text-espresso">
            Aynı bölümden
          </h2>
          <div className="mt-8">
            <ProductGrid products={related} />
          </div>
        </section>
      ) : null}
    </article>
  );
}
