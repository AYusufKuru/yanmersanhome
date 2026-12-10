import type { Metadata } from "next";
import Link from "next/link";
import { LegalHeading, LegalPage } from "@/components/storefront/legal-page";
import { getSellerProfile, paymentSentence } from "@/lib/legal-identity";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Gizlilik politikası",
  description:
    "Yanmersanhome gizlilik politikası: çerezler ve izin, kart bilgilerinin korunması, veri paylaşımı ve site güvenliği.",
  path: "/gizlilik",
});
// Reads seller identity from site settings on each request.
export const instant = false;

export default async function PrivacyPage() {
  const profile = await getSellerProfile();

  return (
    <LegalPage title="Gizlilik politikası">
      <p>
        {profile.brand}, sipariş ve hesap işlemleri için ad soyad, e-posta,
        telefon ve teslimat adresini alır. Bu bilgiler siparişi hazırlamak,
        kargoya vermek, ödeme kaydını tutmak ve gerektiğinde sizinle yazışmak
        için kullanılır. Hangi verinin hangi amaç ve hukuki sebeple işlendiği,
        kimlere aktarıldığı ve haklarınız{" "}
        <Link href="/kvkk" className="text-coffee underline">
          KVKK aydınlatma metninde
        </Link>{" "}
        ayrıntılı yazılıdır.
      </p>

      <LegalHeading>Ödeme ve kart bilgileri</LegalHeading>
      <p>
        {paymentSentence()} Kart numarası ve güvenlik kodu bu sitede istenmez ve
        saklanmaz; kartlı ödemede bu bilgiler yalnızca ödeme kuruluşunun
        sisteminde işlenir.
      </p>

      <LegalHeading>Çerezler</LegalHeading>
      <p>
        Zorunlu çerezler sepeti, oturumu ve çerez tercihinizi hatırlar; bunlar
        olmadan sepet ve hesap çalışmaz. Google ve Meta ölçüm çerezleri yalnızca
        çerez bildiriminde “Analitik ve reklam” seçeneğini seçerseniz yüklenir.
        Sipariş ve şifre sıfırlama sayfalarında ölçüm hiç çalışmaz. Tercihinizi
        sayfa altındaki “Çerez tercihi” bağlantısıyla istediğiniz an
        değiştirebilirsiniz.
      </p>

      <LegalHeading>Paylaşım</LegalHeading>
      <p>
        Bilgiler satılmaz. Kargo şirketi teslimat için ad soyad, telefon ve
        adresi görür. Ödeme kuruluşu, barındırma ve e-posta hizmeti
        sağlayıcıları yalnızca işlerini yapmak için gereken bilgiye erişir.
        Yasal talep hâlinde yetkili kurumlara bilgi verilir.
      </p>

      <LegalHeading>Güvenlik ve saklama</LegalHeading>
      <p>
        Site SSL ile şifrelenir. Şifreler geri çevrilemez biçimde saklanır,
        oturum çerezleri tarayıcı betiklerine kapalıdır ve art arda hatalı
        girişler geçici olarak engellenir. Sipariş kayıtları yasal saklama
        süresi dolmadan silinemez; diğer bilgilerinizin düzeltilmesini veya
        silinmesini {profile.email} adresinden isteyebilirsiniz.
      </p>
    </LegalPage>
  );
}
