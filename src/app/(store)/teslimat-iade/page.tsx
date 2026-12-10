import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/storefront/legal-page";
import { SalesTerms } from "@/components/storefront/sales-terms";
import { getSellerProfile } from "@/lib/legal-identity";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Teslimat ve iade şartları",
  description:
    "Teslimat süresi ve kargo bedeli, hazır ürünlerde 14 gün cayma hakkı, özel ölçülü ürün istisnası ve bedel iadesi.",
  path: "/teslimat-iade",
});
// Reads seller identity from site settings on each request.
export const instant = false;

export default async function DeliveryPage() {
  const profile = await getSellerProfile();

  return (
    <LegalPage title="Teslimat ve iade şartları">
      <p>
        Teslimat, cayma ve iade koşulları aşağıdadır. Aynı koşullar{" "}
        <Link href="/on-bilgilendirme" className="text-coffee underline">
          ön bilgilendirme formunda
        </Link>{" "}
        ve{" "}
        <Link href="/mesafeli-satis" className="text-coffee underline">
          mesafeli satış sözleşmesinde
        </Link>{" "}
        de yer alır.
      </p>
      <SalesTerms profile={profile} />
    </LegalPage>
  );
}
