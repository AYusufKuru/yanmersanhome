import type { Metadata } from "next";
import Link from "next/link";
import { LegalHeading, LegalPage } from "@/components/storefront/legal-page";
import { getSellerProfile } from "@/lib/legal-identity";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Hakkımızda",
  description:
    "Yanmersanhome, Trabzon Sürmene'den mermer, ahşap ve kişisel ürünlerini Türkiye içine kargoyla gönderen çevrim içi mağaza.",
  path: "/hakkimizda",
});
// Reads seller identity from site settings on each request.
export const instant = false;

export default async function AboutPage() {
  const profile = await getSellerProfile();

  return (
    <LegalPage title="Hakkımızda">
      <p>
        {profile.brand}, Trabzon Sürmene&apos;den çalışan, yalnızca kendi
        ürünlerini satan bir çevrim içi mağazadır. Pazaryeri değiliz: sitedeki
        her ürünü biz hazırlar, paketler ve kargoya veririz.
      </p>
      <LegalHeading>Ne satıyoruz</LegalHeading>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <Link href="/kategori/mermer" className="text-coffee underline">
            Mermer ürünler
          </Link>
          : doğal damarlı mermerden sehpa, tabak ve küçük parçalar.
        </li>
        <li>
          <Link href="/kategori/ahsap" className="text-coffee underline">
            Ahşap ürünler
          </Link>
          : ceviz ve dişbudaktan sade, uzun ömürlü parçalar.
        </li>
        <li>
          <Link href="/kategori/kisisel" className="text-coffee underline">
            Kişisel ürünler
          </Link>
          : bakım, keten ve günlük kullanılan küçük parçalar.
        </li>
      </ul>
      <LegalHeading>Nasıl çalışıyoruz</LegalHeading>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Ölçüsü olan ürünlerde standart ölçüyü seçebilir ya da kendi ölçünüzü
          girebilirsiniz; fiyat seçtiğiniz ölçüye göre ürün sayfasında
          hesaplanır.
        </li>
        <li>
          Fiyatlar KDV dahildir. Kargo bedeli ve sipariş toplamı ödeme adımında,
          onay vermeden önce gösterilir.
        </li>
        <li>
          Siparişler Türkiye içine kargoyla gönderilir; kargoya verildikten
          sonra teslimat genellikle 3–10 iş günü sürer.
        </li>
        <li>
          Standart ölçüyle gönderilen ürünlerde 14 gün cayma hakkınız vardır;
          kendi ölçünüzle size özel üretilen ürünlerde cayma hakkı yoktur.
          Ayrıntılar{" "}
          <Link href="/teslimat-iade" className="text-coffee underline">
            teslimat ve iade şartlarında
          </Link>
          .
        </li>
      </ul>
      <LegalHeading>Bize ulaşın</LegalHeading>
      <p>
        {profile.address ? <>{profile.address}. </> : null}
        {profile.phone ? <>Telefon: {profile.phone}. </> : null}
        E-posta: {profile.email}. Tüm kanallar{" "}
        <Link href="/iletisim" className="text-coffee underline">
          iletişim sayfasında
        </Link>
        .
      </p>
    </LegalPage>
  );
}
