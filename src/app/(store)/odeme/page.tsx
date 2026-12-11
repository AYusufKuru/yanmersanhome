import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckoutForm } from "@/components/storefront/checkout-form";
import { DiscountRows } from "@/components/storefront/discount-rows";
import { CheckoutEvent } from "@/components/storefront/track-events";
import { getCustomer, listAddresses } from "@/lib/account";
import { getCartView } from "@/lib/cart";
import { formatPersonName, formatPrice, formatSize } from "@/lib/format";
import {
  activeProvider,
  liveChargeClosed,
  localPreview,
} from "@/lib/payments/providers";

export const metadata: Metadata = {
  title: "Sipariş",
  robots: { index: false, follow: false },
};
export const instant = false;

export default async function CheckoutPage() {
  const [cart, customer] = await Promise.all([getCartView(), getCustomer()]);
  const saved = customer ? await listAddresses(customer.id) : [];
  const ready = cart.lines.some((line) => line.available);
  // Local preview reads as the live store, so no test-mode wording.
  const testMode = activeProvider() === "mock" && !localPreview();
  const paymentClosed = !testMode && Boolean(liveChargeClosed());
  const addresses = saved.map((address) => ({
    id: address.id,
    label: [
      address.label ? formatPersonName(address.label) : "",
      `${formatPersonName(address.district)} / ${formatPersonName(address.city)}`,
    ]
      .filter(Boolean)
      .join(" · "),
    fullName: address.fullName,
    phone: address.phone,
    email: customer?.email ?? "",
    city: address.city,
    district: address.district,
    addressLine: address.line,
    postalCode: address.postalCode ?? "",
  }));
  const defaults = customer
    ? {
        fullName: addresses[0]?.fullName || customer.name,
        phone: addresses[0]?.phone || customer.phone || "",
        email: customer.email,
        city: addresses[0]?.city || "",
        district: addresses[0]?.district || "",
        addressLine: addresses[0]?.addressLine || "",
        postalCode: addresses[0]?.postalCode || "",
      }
    : undefined;

  const lines = cart.lines.filter((line) => line.available);
  const summary = (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl text-espresso">Sipariş özeti</h2>
        <Link href="/sepet" className="text-sm text-coffee underline">
          Düzenle
        </Link>
      </div>
      <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1 text-sm">
        {lines.map((line) => (
          <li
            key={`${line.productId}-${line.sizeLabel}`}
            className="flex items-start gap-3"
          >
            <span className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-cream">
              {line.image ? (
                <Image
                  src={line.image}
                  alt={line.imageAlt}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : null}
            </span>
            <span className="min-w-0 flex-1 text-espresso">
              {line.name}
              <span className="block text-xs text-muted">
                {line.sizeLabel ? `${formatSize(line.sizeLabel)} · ` : ""}
                {line.quantity} adet
              </span>
              {line.madeToOrder ? (
                <span className="block text-xs text-coffee">
                  Özel ölçü: size özel kesilir, cayma hakkı yoktur.
                </span>
              ) : null}
            </span>
            <span className="shrink-0 text-espresso">
              {formatPrice(line.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Ara toplam</dt>
          <dd className="text-espresso">{formatPrice(cart.subtotal)}</dd>
        </div>
        <DiscountRows cart={cart} />
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Kargo</dt>
          <dd className="text-espresso">
            {cart.shippingFee > 0 ? formatPrice(cart.shippingFee) : "Ücretsiz"}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
          <dt className="text-espresso">Toplam</dt>
          <dd className="font-display text-2xl text-espresso">
            {formatPrice(cart.total)}
          </dd>
        </div>
      </dl>
      <p className="mt-1 text-xs text-muted">
        Fiyatlar Türk lirasıdır ve KDV dahildir. Kargoya verildikten sonra
        teslimat genellikle 3–10 iş günü sürer.
      </p>
    </div>
  );

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="legal-panel rounded-3xl border border-line p-5 sm:p-8">
        <ol className="flex flex-wrap items-center gap-2 text-xs tracking-[0.14em] text-muted uppercase">
          <li>
            <Link href="/sepet" className="hover:text-coffee">
              Sepet
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li aria-current="step" className="text-coffee">
            Teslimat ve onay
          </li>
          <li aria-hidden="true">›</li>
          <li>{testMode ? "Test ödemesi" : "Güvenli ödeme"}</li>
        </ol>
        <h1 className="font-display mt-3 text-3xl text-espresso sm:text-4xl">
          Sipariş
        </h1>
        {paymentClosed ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            Online ödeme şu an kapalı olduğu için sipariş alınamıyor.
          </p>
        ) : !customer ? (
          <p className="mt-2 text-sm text-muted">
            Hesap açmadan sipariş verebilirsiniz. Hesabınız var mı?{" "}
            <Link
              href="/hesap?sonra=odeme"
              className="text-coffee underline underline-offset-2"
            >
              Giriş yapın
            </Link>
            , kayıtlı adresleriniz gelsin.
          </p>
        ) : null}
        {ready ? (
          <div className="mt-6">
            <CheckoutEvent value={cart.total} />
            <CheckoutForm
              accountEmail={customer?.email}
              defaults={defaults}
              addresses={addresses}
              testMode={testMode}
              summary={summary}
            />
          </div>
        ) : (
          <div className="mt-6">
            <p className="text-sm text-muted">Sepetiniz boş.</p>
            <Link
              href="/"
              className="mt-4 inline-flex h-12 items-center rounded-full bg-coffee px-6 text-sm text-background"
            >
              Vitrine dön
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
