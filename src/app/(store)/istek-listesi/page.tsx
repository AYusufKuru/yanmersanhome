import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  addSavedToCart,
  removeSaved,
} from "@/app/(store)/istek-listesi/actions";
import { StockAlertForm } from "@/components/storefront/stock-alert-form";
import { getCustomer } from "@/lib/account";
import { formatPrice } from "@/lib/format";
import { getWishlistView } from "@/lib/wishlist";

export const metadata: Metadata = {
  title: "İstek listesi",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function WishlistPage() {
  const [lines, customer] = await Promise.all([
    getWishlistView(),
    getCustomer(),
  ]);

  if (lines.length === 0) {
    return (
      <section className="mx-auto w-full max-w-lg px-4 py-12 sm:px-6 sm:py-16">
        <div className="surface-panel rounded-3xl border border-line p-6 text-center sm:p-10">
          <p className="text-[11px] tracking-[0.18em] text-coffee uppercase">
            İstek listesi
          </p>
          <h1 className="font-display mt-3 text-4xl text-espresso">
            İstek listeniz boş
          </h1>
          <p className="mt-3 text-base leading-7 text-muted">
            Kalp işaretlediğiniz parçalar burada durur.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex h-12 items-center rounded-full bg-coffee px-6 text-sm text-background"
          >
            Vitrine dön
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="surface-panel rounded-3xl border border-line p-5 sm:p-8">
        <p className="text-[11px] tracking-[0.18em] text-coffee uppercase">
          {lines.length} parça
        </p>
        <h1 className="font-display mt-2 text-4xl text-espresso">
          İstek listesi
        </h1>
        <ul className="mt-8 divide-y divide-line rounded-2xl border border-line bg-card px-4 sm:px-6">
          {lines.map((line) => (
            <li key={line.productId} className="flex gap-4 py-5">
              <Link
                href={`/urun/${line.slug}`}
                className="relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-cream"
              >
                {line.image ? (
                  <Image
                    src={line.image}
                    alt={line.imageAlt}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                ) : null}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/urun/${line.slug}`}
                    className="font-display text-xl leading-snug text-espresso"
                  >
                    {line.name}
                  </Link>
                  <p className="shrink-0 text-sm text-espresso">
                    {line.available ? formatPrice(line.price) : "Stokta yok"}
                  </p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  {line.available ? (
                    <form action={addSavedToCart}>
                      <input type="hidden" name="slug" value={line.slug} />
                      <input type="hidden" name="quantity" value="1" />
                      <button
                        type="submit"
                        className="inline-flex h-10 items-center rounded-full bg-coffee px-4 text-sm text-background"
                      >
                        Sepete ekle
                      </button>
                    </form>
                  ) : (
                    <p className="text-sm text-muted">
                      Şu an satın alınamıyor.
                    </p>
                  )}
                  <form action={removeSaved}>
                    <input
                      type="hidden"
                      name="productId"
                      value={line.productId}
                    />
                    <button
                      type="submit"
                      className="h-10 text-sm text-muted hover:text-espresso"
                    >
                      Kaldır
                    </button>
                  </form>
                </div>
                {line.soldOut ? (
                  <StockAlertForm
                    slug={line.slug}
                    email={customer?.email}
                    compact
                  />
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
