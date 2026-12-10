import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalHeading,
  LegalPage,
  SellerFacts,
} from "@/components/storefront/legal-page";
import { SalesTerms } from "@/components/storefront/sales-terms";
import { getSellerProfile } from "@/lib/legal-identity";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Ön bilgilendirme formu",
  description:
    "Sipariş öncesi bilgiler: satıcı, KDV dahil fiyat, ödeme, teslimat süresi, cayma hakkı ve özel ölçülü ürün istisnası.",
  path: "/on-bilgilendirme",
});
// Reads seller identity from site settings on each request.
export const instant = false;

export default async function PreInformationPage() {
  const profile = await getSellerProfile();

  return (
    <LegalPage title="Ön bilgilendirme formu">
      <p>
        Bu form, Mesafeli Sözleşmeler Yönetmeliği madde 5 uyarınca, siparişi
        vermeden önce bilmeniz gereken bilgileri içerir. Siparişinize özel ürün,
        adet, fiyat ve kargo bilgileri ödeme adımındaki sipariş özetinde yer
        alır ve bu formun parçasıdır.
      </p>

      <LegalHeading>Satıcı</LegalHeading>
      <SellerFacts profile={profile} />

      <LegalHeading>Ürünün temel nitelikleri</LegalHeading>
      <p>
        Ürünün malzemesi, ölçüsü ve özellikleri ürün sayfasındaki açıklamada,
        seçtiğiniz ölçü ve adet sepet ile sipariş özetinde gösterilir.
      </p>

      <SalesTerms profile={profile} />

      <p>
        Siparişi tamamlamadan önce bu formu ve{" "}
        <Link href="/mesafeli-satis" className="text-coffee underline">
          mesafeli satış sözleşmesini
        </Link>{" "}
        onaylamanız istenir.
      </p>
    </LegalPage>
  );
}
