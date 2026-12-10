"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { addToCart } from "@/app/(store)/sepet/actions";
import { ProductPhotos } from "@/components/storefront/product-photos";
import { RatingSummary } from "@/components/storefront/rating-summary";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { track } from "@/lib/analytics";

export type RailProduct = {
  slug: string;
  name: string;
  price: number;
  priceLabel: string;
  compareLabel: string | null;
  stock: number;
  imageAlt: string;
  images: { url: string; alt: string }[];
  ratingAverage: number | null;
  reviewCount: number;
  questionCount: number;
  saved: boolean;
};

const banners: Record<string, { src: string; alt: string }> = {
  mermer: {
    src: "/home/banner-mermer.jpg",
    alt: "Beyaz mermer masa ve traverten servis",
  },
  ahsap: {
    src: "/home/banner-ahsap.jpg",
    alt: "Ceviz servis tahtası ve ahşap kase",
  },
  kisisel: {
    src: "/home/banner-kisisel.jpg",
    alt: "Keten peçete, mermer sabunluk ve pirinç tepsi",
  },
};

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 sm:h-6 sm:w-6"
      aria-hidden="true"
    >
      <path
        d={
          direction === "right"
            ? "M9 5.5 15.5 12 9 18.5"
            : "M15 5.5 8.5 12 15 18.5"
        }
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RailActions({
  slug,
  stock,
  price,
}: {
  slug: string;
  stock: number;
  price: number;
}) {
  const [state, action, pending] = useActionState(addToCart, {});
  const outOfStock = stock < 1;
  const disabled = outOfStock || pending;

  useEffect(() => {
    if (state.added) {
      window.dispatchEvent(new Event("yanmersan:open-cart"));
    }
  }, [state.added]);

  return (
    <form
      action={action}
      onSubmit={() => {
        track("AddToCart", {
          content_ids: [slug],
          value: price,
          currency: "TRY",
        });
      }}
      className="mt-3"
    >
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="quantity" value="1" />
      {/* One quiet action keeps the shelf calm; "Hemen al" lives on the
          product page. */}
      <button
        type="submit"
        name="intent"
        value="cart"
        disabled={disabled}
        className="inline-flex h-8 w-full items-center justify-center rounded-full border border-coffee/35 px-1 text-[9px] font-semibold tracking-[0.04em] text-coffee uppercase transition-colors hover:border-coffee hover:bg-coffee hover:text-[#fbf6ef] disabled:opacity-45 sm:h-9 sm:px-3 sm:text-[11px] sm:tracking-[0.14em]"
      >
        {pending ? "Ekleniyor" : "Sepete ekle"}
      </button>
      {state.error ? (
        <p role="alert" className="text-[11px] text-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

function RailCard({ product }: { product: RailProduct }) {
  const compare = product.compareLabel;
  const photos =
    product.images.length > 0
      ? product.images
      : [{ url: "", alt: product.imageAlt }];

  return (
    <article
      data-rail-card
      className="w-[calc((100%-1rem)/3)] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"
    >
      <div className="relative" data-rail-photo>
        <Link href={`/urun/${product.slug}`} className="block">
          <ProductPhotos
            images={photos.filter((image) => image.url)}
            fallbackAlt={product.name}
            sizes="(min-width: 1024px) 22vw, (min-width: 640px) 40vw, 30vw"
          />
        </Link>
        <div className="absolute top-2 right-2 z-10 sm:top-3 sm:right-3">
          <WishlistButton
            slug={product.slug}
            saved={product.saved}
            variant="overlay"
          />
        </div>
      </div>
      <Link
        href={`/urun/${product.slug}`}
        className="mt-2 block min-w-0 sm:mt-3"
      >
        <h3 className="font-display line-clamp-2 text-sm leading-tight text-espresso sm:text-xl sm:leading-snug">
          {product.name}
        </h3>
      </Link>
      {product.reviewCount > 0 || product.questionCount > 0 ? (
        <div className="mt-1">
          <RatingSummary
            ratingAverage={product.ratingAverage}
            reviewCount={product.reviewCount}
            questionCount={product.questionCount}
            size="xs"
          />
        </div>
      ) : null}
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
        {product.stock > 0 ? (
          <span className="font-display text-base text-espresso sm:text-2xl">
            {product.priceLabel}
          </span>
        ) : (
          <span className="text-sm text-espresso/40">Stokta yok</span>
        )}
        {compare && product.stock > 0 ? (
          <span className="text-sm text-muted line-through">{compare}</span>
        ) : null}
      </p>
      {product.stock > 0 ? (
        <RailActions
          slug={product.slug}
          stock={product.stock}
          price={product.price}
        />
      ) : null}
    </article>
  );
}

export function CollectionRail({
  slug,
  name,
  headline,
  products,
}: {
  slug: string;
  name: string;
  headline: string;
  products: RailProduct[];
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  // Assume more cards until measured, so "next" is never wrongly disabled.
  const [atEnd, setAtEnd] = useState(products.length <= 1);
  const [arrowTop, setArrowTop] = useState(96);
  const banner = banners[slug];

  function syncEdges() {
    const node = scroller.current;
    if (!node) {
      return;
    }
    const max = node.scrollWidth - node.clientWidth;
    setAtStart(node.scrollLeft <= 2);
    setAtEnd(max <= 2 || node.scrollLeft >= max - 2);
    const photo = node.querySelector<HTMLElement>("[data-rail-photo]");
    if (photo) {
      const next = photo.offsetTop + photo.offsetHeight / 2;
      setArrowTop((current) => (Math.abs(current - next) < 1 ? current : next));
    }
  }

  useEffect(() => {
    syncEdges();
    const node = scroller.current;
    if (!node) {
      return;
    }
    // The scroller keeps its own size while photos load and the cards
    // widen, so watch the cards too, not only the scroller.
    const observer = new ResizeObserver(syncEdges);
    observer.observe(node);
    for (const child of Array.from(node.children)) {
      observer.observe(child);
    }
    window.addEventListener("load", syncEdges);
    return () => {
      observer.disconnect();
      window.removeEventListener("load", syncEdges);
    };
  }, [products.length]);

  function step(direction: 1 | -1) {
    const node = scroller.current;
    const card = node?.querySelector<HTMLElement>("[data-rail-card]");
    if (!node || !card) {
      return;
    }
    const styles = window.getComputedStyle(node);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "0") || 0;
    const distance = card.getBoundingClientRect().width + gap;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    node.scrollBy({
      left: direction * distance,
      behavior: reduce ? "auto" : "smooth",
    });
  }

  return (
    <section aria-label={name}>
      <Link
        href={`/kategori/${slug}`}
        className="group relative block overflow-hidden"
      >
        <div className="relative aspect-[16/9] min-h-52 sm:aspect-[21/8] sm:min-h-64">
          {banner ? (
            <Image
              src={banner.src}
              alt={banner.alt}
              fill
              sizes="(min-width: 1280px) 1100px, 100vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#8c6239] via-[#4a3426] to-[#2a1c14]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#2a1c14]/75 via-[#2a1c14]/35 to-[#2a1c14]/15" />
          <div className="absolute inset-0 flex flex-col items-start justify-end gap-3 p-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:p-8">
            <span className="font-display block max-w-[14rem] text-[1.65rem] leading-tight text-[#fbf6ef] sm:max-w-xl sm:text-4xl">
              {headline}
            </span>
            <span className="inline-flex shrink-0 items-center rounded-full border border-[#e6d3b0]/80 bg-[#2a1c14]/45 px-3 py-1.5 text-[10px] tracking-[0.12em] text-[#f6efe4] uppercase backdrop-blur-sm sm:px-4 sm:text-xs sm:tracking-[0.16em]">
              Koleksiyonu keşfet
              <span aria-hidden="true" className="ml-1.5">
                →
              </span>
            </span>
          </div>
        </div>
      </Link>

      <div className="mt-6 flex items-end justify-between gap-4 px-4 sm:px-10">
        <h2 className="font-display text-2xl text-espresso sm:text-3xl">
          {name}
        </h2>
      </div>

      <div className="relative mt-5 px-4 sm:px-10">
        <div
          ref={scroller}
          onScroll={syncEdges}
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
        >
          {products.map((product) => (
            <RailCard key={product.slug} product={product} />
          ))}
        </div>
        <button
          type="button"
          aria-label="Önceki ürün"
          disabled={atStart}
          onClick={() => step(-1)}
          className="absolute left-1 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-espresso text-[#fbf6ef] shadow-[0_12px_28px_-8px_rgb(42_28_20/0.7)] ring-2 ring-[#fffcf8] transition hover:bg-[#3a281d] disabled:pointer-events-none disabled:opacity-0 sm:left-2 sm:h-12 sm:w-12 sm:ring-4"
          style={{ top: arrowTop }}
        >
          <Chevron direction="left" />
        </button>
        <button
          type="button"
          aria-label="Sonraki ürün"
          disabled={atEnd}
          onClick={() => step(1)}
          className="absolute right-1 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-espresso text-[#fbf6ef] shadow-[0_12px_28px_-8px_rgb(42_28_20/0.7)] ring-2 ring-[#fffcf8] transition hover:bg-[#3a281d] disabled:pointer-events-none disabled:opacity-0 sm:right-2 sm:h-12 sm:w-12 sm:ring-4"
          style={{ top: arrowTop }}
        >
          <Chevron direction="right" />
        </button>
      </div>
    </section>
  );
}
