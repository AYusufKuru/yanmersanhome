import { cookies } from "next/headers";
import { CookieConsent } from "@/components/storefront/cookie-consent";
import { Footer } from "@/components/storefront/footer";
import { Header } from "@/components/storefront/header";
import { SiteBackButton } from "@/components/storefront/site-back-button";
import { WhatsAppButton } from "@/components/storefront/whatsapp-button";
import { getCustomer } from "@/lib/account";
import { consentCookieName, parseConsent } from "@/lib/analytics";
import { getCartView } from "@/lib/cart";
import { listRootCategories } from "@/lib/catalog";
import { getWishlistCount } from "@/lib/wishlist";

export const instant = false;

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [categories, cart, customer, jar, wishlistCount] = await Promise.all([
    listRootCategories(),
    getCartView(),
    getCustomer(),
    cookies(),
    getWishlistCount(),
  ]);
  const consent = parseConsent(jar.get(consentCookieName)?.value);

  return (
    <div className="store-surface flex min-h-full flex-1 flex-col">
      <Header
        categories={categories}
        cart={cart}
        wishlistCount={wishlistCount}
        accountName={customer?.name ?? null}
      />
      <SiteBackButton />
      <main id="icerik" className="flex flex-1 flex-col">
        {children}
      </main>
      <Footer categories={categories} />
      <WhatsAppButton />
      <CookieConsent initial={consent} />
    </div>
  );
}
