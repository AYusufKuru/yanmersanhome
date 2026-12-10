"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import {
  removeCoupon,
  removeFromCart,
  submitCoupon,
  updateCartQuantity,
} from "@/app/(store)/sepet/actions";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import {
  freeShippingProgress,
  type CartView,
  type CartViewLine,
} from "@/lib/cart-view";
import { formatPrice, formatSize } from "@/lib/format";

function QuantityForm({
  productId,
  sizeLabel,
  quantity,
  stock,
}: {
  productId: string;
  sizeLabel: string;
  quantity: number;
  stock: number;
}) {
  return (
    <div className="inline-flex items-center rounded-full bg-background">
      <form action={updateCartQuantity}>
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="sizeLabel" value={sizeLabel} />
        <input type="hidden" name="quantity" value={quantity - 1} />
        <button
          type="submit"
          className="grid h-10 w-10 place-items-center rounded-full text-lg text-espresso"
          aria-label="Adedi azalt"
        >
          −
        </button>
      </form>
      <span className="min-w-5 text-center text-sm text-espresso">
        {quantity}
      </span>
      <form action={updateCartQuantity}>
        <input type="hidden" name="productId" value={productId} />
        <input type="hidden" name="sizeLabel" value={sizeLabel} />
        <input type="hidden" name="quantity" value={quantity + 1} />
        <button
          type="submit"
          disabled={quantity >= stock}
          className="grid h-10 w-10 place-items-center rounded-full text-lg text-espresso disabled:opacity-40"
          aria-label="Adedi artır"
        >
          +
        </button>
      </form>
    </div>
  );
}

/** Two steps, so a stray tap does not empty a line. */
function RemoveLine({ line }: { line: CartViewLine }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="h-10 text-sm text-muted hover:text-espresso"
      >
        Kaldır
      </button>
    );
  }
  return (
    <form action={removeFromCart} className="flex items-center gap-3 text-sm">
      <input type="hidden" name="productId" value={line.productId} />
      <input type="hidden" name="sizeLabel" value={line.sizeLabel} />
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="h-10 text-muted hover:text-espresso"
      >
        Vazgeç
      </button>
      <button type="submit" className="h-10 font-medium text-danger">
        Evet, kaldır
      </button>
    </form>
  );
}

function LineItem({ line }: { line: CartViewLine }) {
  return (
    <li className="flex gap-4 py-5">
      <div className="relative h-28 w-24 shrink-0">
        <Link
          href={`/urun/${line.slug}`}
          className="absolute inset-0 overflow-hidden rounded-2xl bg-cream"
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
        <div className="absolute top-1.5 right-1.5">
          <WishlistButton slug={line.slug} saved={line.saved} variant="cart" />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/urun/${line.slug}`}
            className="font-display text-xl leading-snug text-espresso"
          >
            {line.name}
          </Link>
          <p className="shrink-0 text-sm text-espresso">
            {formatPrice(line.lineTotal)}
          </p>
        </div>
        {line.sizeLabel || line.quantity > 1 ? (
          <p className="mt-1 text-sm text-muted">
            {line.sizeLabel ? formatSize(line.sizeLabel) : ""}
            {line.sizeLabel && line.quantity > 1 ? " · " : ""}
            {line.quantity > 1
              ? `${line.quantity} × ${formatPrice(line.unitPrice)}`
              : ""}
          </p>
        ) : null}
        {line.madeToOrder ? (
          <p className="mt-1 text-xs text-coffee">
            Özel ölçü: size özel kesilir, cayma hakkı yoktur.
          </p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <QuantityForm
            productId={line.productId}
            sizeLabel={line.sizeLabel}
            quantity={line.quantity}
            stock={line.stock}
          />
          <RemoveLine line={line} />
        </div>
      </div>
    </li>
  );
}

function FreeShipping({ cart }: { cart: CartView }) {
  const progress = freeShippingProgress(cart);
  if (!progress || !cart.lines.some((line) => line.available)) {
    return null;
  }
  return (
    <div className="mt-6 rounded-2xl bg-[#f3e6d6] px-4 py-3">
      <p className="text-sm text-espresso">
        {progress.remaining > 0
          ? `Kargonun ücretsiz olması için ${formatPrice(progress.remaining)} daha ekleyin.`
          : "Kargo ücretsiz."}
      </p>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/70"
        role="progressbar"
        aria-label="Ücretsiz kargoya kalan tutar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress.ratio * 100)}
      >
        <div
          className="h-full rounded-full bg-coffee transition-[width] duration-500 ease-out motion-reduce:transition-none"
          style={{ width: `${progress.ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

function Summary({ cart, idPrefix }: { cart: CartView; idPrefix: string }) {
  const [couponState, couponAction, couponPending] = useActionState(
    submitCoupon,
    {},
  );
  const canCheckout = cart.lines.some((line) => line.available);

  return (
    <div className="rounded-3xl border border-line bg-card p-5 sm:p-6">
      <p className="font-display text-2xl text-espresso">Özet</p>
      <details
        className="group mt-4"
        open={
          Boolean(cart.couponCode || couponState.error || cart.couponMessage) ||
          undefined
        }
      >
        <summary className="cursor-pointer list-none text-sm text-coffee underline underline-offset-2 [&::-webkit-details-marker]:hidden">
          Kupon kodunuz var mı?
        </summary>
        <form action={couponAction} className="mt-3">
          <label htmlFor={`${idPrefix}-kupon`} className="sr-only">
            Kupon kodu
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id={`${idPrefix}-kupon`}
              name="code"
              defaultValue={cart.couponCode ?? ""}
              autoComplete="off"
              className="h-11 min-w-0 flex-1 rounded-full bg-background px-4 text-sm text-espresso uppercase outline-none placeholder:text-muted"
              placeholder="Kod"
            />
            <button
              type="submit"
              disabled={couponPending}
              className="h-11 shrink-0 rounded-full bg-espresso px-4 text-sm text-background disabled:opacity-60"
            >
              Uygula
            </button>
          </div>
          {couponState.error ? (
            <p role="alert" className="mt-2 text-sm text-danger">
              {couponState.error}
            </p>
          ) : null}
          {cart.couponMessage ? (
            <p role="alert" className="mt-2 text-sm text-danger">
              {cart.couponMessage}
            </p>
          ) : null}
        </form>
        {cart.couponCode ? (
          <form action={removeCoupon} className="mt-2">
            <button type="submit" className="h-10 text-sm text-muted">
              Kuponu kaldır ({cart.couponCode})
            </button>
          </form>
        ) : null}
      </details>

      <FreeShipping cart={cart} />
      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Ara toplam</dt>
          <dd className="text-espresso">{formatPrice(cart.subtotal)}</dd>
        </div>
        {cart.discount > 0 || cart.offerNote ? (
          <div className="flex justify-between gap-4">
            <dt className="text-muted">İndirim</dt>
            <dd className="text-right text-espresso">
              {formatPrice(cart.discount)}
              {cart.offerNote ? (
                <span className="mt-1 block text-xs text-coffee">
                  {cart.offerNote}
                </span>
              ) : null}
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Kargo</dt>
          <dd className="text-espresso">
            {cart.shippingFee > 0 ? formatPrice(cart.shippingFee) : "Ücretsiz"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
          <dt className="text-espresso">Toplam</dt>
          <dd className="font-display text-3xl text-espresso">
            {formatPrice(cart.total)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-muted">
        Fiyatlar Türk lirasıdır ve KDV dahildir.
      </p>
      {canCheckout ? (
        <Link
          href="/odeme"
          className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-coffee text-sm text-background"
        >
          Devam et
        </Link>
      ) : null}
      <p className="mt-4 text-sm leading-6 text-muted">
        Tutarlar sunucuda, güncel ürün fiyatından hesaplanır.
      </p>
    </div>
  );
}

export function CartPanel({
  cart,
  idPrefix,
  variant = "page",
}: {
  cart: CartView;
  idPrefix: string;
  variant?: "page" | "drawer";
}) {
  const available = cart.lines.filter((line) => line.available);
  const unavailable = cart.lines.filter((line) => !line.available);
  const Heading = variant === "page" ? "h1" : "h2";

  if (cart.lines.length === 0) {
    return (
      <div
        className={
          variant === "page" ? "mx-auto max-w-lg py-8 text-center" : "py-4"
        }
      >
        <p className="text-[11px] tracking-[0.18em] text-coffee uppercase">
          Sepet
        </p>
        <Heading className="font-display mt-3 text-4xl text-espresso">
          Sepetiniz boş
        </Heading>
        <p className="mt-3 text-base leading-7 text-muted">
          Beğendiğiniz parçalar burada toplanır.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center rounded-full bg-coffee px-6 text-sm text-background"
        >
          Vitrine dön
        </Link>
      </div>
    );
  }

  const lines = (
    <div className="rounded-3xl border border-line bg-card px-4 sm:px-6">
      <ul className="divide-y divide-line">
        {available.map((line) => (
          <LineItem key={`${line.productId}-${line.sizeLabel}`} line={line} />
        ))}
      </ul>
      {unavailable.length > 0 ? (
        <ul className="border-t border-line">
          {unavailable.map((line) => (
            <li key={`${line.productId}-${line.sizeLabel}`} className="py-5">
              <p className="font-display text-lg text-espresso">
                {line.name}
                {line.sizeLabel ? ` · ${formatSize(line.sizeLabel)}` : ""}
              </p>
              <p className="mt-1 text-sm text-muted">
                Bu parça artık yayında değil veya stokta yok.
              </p>
              <form action={removeFromCart}>
                <input type="hidden" name="productId" value={line.productId} />
                <input type="hidden" name="sizeLabel" value={line.sizeLabel} />
                <button
                  type="submit"
                  className="mt-2 h-10 text-sm text-muted hover:text-espresso"
                >
                  Kaldır
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
      {available.length === 0 ? (
        <div className="border-t border-line py-5">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-full bg-coffee px-5 text-sm text-background"
          >
            Alışverişe devam et
          </Link>
        </div>
      ) : null}
    </div>
  );

  const heading = (
    <div className={variant === "drawer" ? "pr-12" : undefined}>
      <p className="text-[11px] tracking-[0.18em] text-coffee uppercase">
        {cart.count} parça
      </p>
      <Heading className="font-display mt-2 text-4xl text-espresso">
        Sepet
      </Heading>
    </div>
  );

  if (variant === "drawer") {
    return (
      <div>
        {heading}
        <div className="mt-5">{lines}</div>
        <div className="mt-5">
          <Summary cart={cart} idPrefix={idPrefix} />
        </div>
      </div>
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
      <div>
        {heading}
        <div className="mt-8">{lines}</div>
      </div>
      <aside className="mt-8 lg:sticky lg:top-28 lg:mt-0">
        <Summary cart={cart} idPrefix={idPrefix} />
      </aside>
    </div>
  );
}
