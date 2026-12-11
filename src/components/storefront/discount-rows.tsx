import type { CartView } from "@/lib/cart-view";
import { formatPrice } from "@/lib/format";

/** One row per campaign and one for the coupon, inside a <dl>. */
export function DiscountRows({
  cart,
}: {
  cart: Pick<CartView, "offers" | "couponDiscount" | "couponCode">;
}) {
  return (
    <>
      {cart.offers.map((offer) => (
        <div key={offer.label} className="flex justify-between gap-4">
          <dt className="flex min-w-0 items-center gap-2 text-coffee">
            <span className="shrink-0 rounded-full bg-cream px-2 py-0.5 text-[11px] font-medium tracking-wide uppercase">
              Kampanya
            </span>
            <span className="truncate">{offer.label}</span>
          </dt>
          <dd className="shrink-0 text-coffee">−{formatPrice(offer.amount)}</dd>
        </div>
      ))}
      {cart.couponDiscount > 0 ? (
        <div className="flex justify-between gap-4">
          <dt className="text-muted">
            Kupon{cart.couponCode ? ` (${cart.couponCode})` : ""}
          </dt>
          <dd className="text-espresso">−{formatPrice(cart.couponDiscount)}</dd>
        </div>
      ) : null}
    </>
  );
}
