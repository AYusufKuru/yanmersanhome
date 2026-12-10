import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { CookieConsent } from "@/components/storefront/cookie-consent";
import { Footer } from "@/components/storefront/footer";
import { Header } from "@/components/storefront/header";
import { SiteBackButton } from "@/components/storefront/site-back-button";
import { getCustomer } from "@/lib/account";
import { consentCookieName, parseConsent } from "@/lib/analytics";
import { getCartView } from "@/lib/cart";
import { emptyCart } from "@/lib/cart-view";
import { listRootCategories } from "@/lib/catalog";
import { getWishlistCount } from "@/lib/wishlist";

export const instant = false;

export const metadata: Metadata = {
  title: "Sayfa bulunamadı",
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  let categories: Awaited<ReturnType<typeof listRootCategories>> = [];
  let cart = emptyCart;
  let accountName: string | null = null;
  let wishlistCount = 0;
  let consent: ReturnType<typeof parseConsent> = null;
  try {
    const [loadedCategories, loadedCart, customer, jar, savedCount] =
      await Promise.all([
        listRootCategories(),
        getCartView(),
        getCustomer(),
        cookies(),
        getWishlistCount(),
      ]);
    consent = parseConsent(jar.get(consentCookieName)?.value);
    categories = loadedCategories;
    cart = loadedCart;
    accountName = customer?.name ?? null;
    wishlistCount = savedCount;
  } catch {
    categories = [];
  }

  return (
    <div className="store-surface flex min-h-full flex-1 flex-col">
      <Header
        categories={categories}
        cart={cart}
        wishlistCount={wishlistCount}
        accountName={accountName}
      />
      <SiteBackButton />
      <main id="icerik" className="flex-1">
        <section className="mx-auto w-full max-w-xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="surface-panel flex flex-col items-start rounded-3xl border border-line p-6 sm:p-10">
            <h1 className="font-display text-4xl text-espresso">
              Sayfa bulunamadı
            </h1>
            <p className="mt-4 text-base leading-7 text-muted">
              Aradığınız sayfa yok. Vitrinden devam edebilirsiniz.
            </p>
            <Link
              href="/"
              className="mt-8 inline-flex h-12 items-center rounded-full bg-coffee px-6 text-sm text-background"
            >
              Ana sayfa
            </Link>
          </div>
        </section>
      </main>
      <Footer categories={categories} />
      <CookieConsent initial={consent} />
    </div>
  );
}
