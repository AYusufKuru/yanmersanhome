import type { Metadata } from "next";
import { CartPanel } from "@/components/storefront/cart-panel";
import { Suggestions } from "@/components/storefront/suggestions";
import { getCartView } from "@/lib/cart";

export const metadata: Metadata = {
  title: "Sepet",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function CartPage() {
  const cart = await getCartView();
  const nothingToBuy = !cart.lines.some((line) => line.available);

  return (
    <>
      <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="surface-panel rounded-3xl border border-line p-5 sm:p-8">
          <CartPanel cart={cart} idPrefix="sayfa" variant="page" />
          {nothingToBuy ? (
            <Suggestions title="Bunlar ilginizi çekebilir" />
          ) : null}
        </div>
      </section>
    </>
  );
}
