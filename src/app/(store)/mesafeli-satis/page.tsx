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
  title: "Mesafeli satış sözleşmesi",
  description:
    "Yanmersanhome ile alıcı arasındaki mesafeli satış sözleşmesi: taraflar, konu, teslimat, cayma, iade ve uyuşmazlık çözümü.",
  path: "/mesafeli-satis",
});
// Reads seller identity from site settings on each request.
export const instant = false;

export default async function DistanceSalesPage() {
  const profile = await getSellerProfile();

  return (
    <LegalPage title="Mesafeli satış sözleşmesi">
      <p>
        Bu sözleşme, {profile.site} üzerinden verilen sipariş için alıcı ile
        satıcı arasında, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve
        Mesafeli Sözleşmeler Yönetmeliği uyarınca elektronik ortamda kurulur.
      </p>

      <LegalHeading>1. Satıcı</LegalHeading>
      <SellerFacts profile={profile} />

      <LegalHeading>2. Alıcı</LegalHeading>
      <p>
        Alıcı; sipariş formuna yazdığı ad soyad, e-posta, telefon ve teslimat
        adresiyle tanımlanan kişidir. Bu bilgiler sipariş kaydında saklanır ve
        sipariş sayfasında gösterilir.
      </p>

      <LegalHeading>3. Konu</LegalHeading>
      <p>
        Sözleşmenin konusu; ürünlerin nitelikleri, adedi, KDV dahil satış
        fiyatı, kargo bedeli ve ödeme şekli ödeme adımındaki sipariş özetinde
        gösterilen siparişin satışı ve teslimidir. Alıcı, siparişi vermeden önce{" "}
        <Link href="/on-bilgilendirme" className="text-coffee underline">
          ön bilgilendirme formunu
        </Link>{" "}
        okuyup onaylar.
      </p>

      <LegalHeading>4. Yürürlük</LegalHeading>
      <p>
        Alıcı, ödeme adımında bu sözleşmeyi ve ön bilgilendirme formunu
        onaylayıp siparişi kaydettiğinde onay zamanı sipariş kaydına yazılır.
        Satış, ödeme onaylandığında kesinleşir. Sözleşme metni bu sayfada her
        zaman erişilebilir.
      </p>

      <SalesTerms profile={profile} />

      <LegalHeading>Kişisel veriler</LegalHeading>
      <p>
        Siparişle ilgili kişisel veriler{" "}
        <Link href="/kvkk" className="text-coffee underline">
          KVKK aydınlatma metnine
        </Link>{" "}
        ve{" "}
        <Link href="/gizlilik" className="text-coffee underline">
          gizlilik politikasına
        </Link>{" "}
        göre işlenir.
      </p>
    </LegalPage>
  );
}
