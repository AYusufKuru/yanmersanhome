import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalHeading,
  LegalPage,
  SellerFacts,
} from "@/components/storefront/legal-page";
import { getSellerProfile } from "@/lib/legal-identity";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "KVKK aydınlatma metni",
  description:
    "Hangi kişisel verilerin hangi amaç ve hukuki sebeple işlendiği, kimlere aktarıldığı ve KVKK madde 11 kapsamındaki haklarınız.",
  path: "/kvkk",
});
// Reads seller identity from site settings on each request.
export const instant = false;

export default async function KvkkNoticePage() {
  const profile = await getSellerProfile();

  return (
    <LegalPage title="KVKK aydınlatma metni">
      <p>
        Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) madde 10
        uyarınca, {profile.site} sitesini kullanırken işlenen kişisel veriler
        hakkında bilgi vermek için hazırlanmıştır. Bu bir bilgilendirmedir; onay
        yerine geçmez ve sizden onay istemez.
      </p>

      <LegalHeading>1. Veri sorumlusu</LegalHeading>
      <p>Veri sorumlusu, aşağıda bilgileri yer alan satıcıdır:</p>
      <SellerFacts profile={profile} />

      <LegalHeading>2. İşlenen veriler</LegalHeading>
      <ul className="list-disc space-y-2 pl-5">
        <li>Kimlik ve iletişim: ad soyad, e-posta, telefon.</li>
        <li>
          Teslimat ve fatura: il, ilçe, açık adres, posta kodu; kurumsal
          faturada unvan, vergi numarası ve vergi dairesi.
        </li>
        <li>
          Sipariş ve ödeme kayıtları: sipariş içeriği, tutarlar, kupon, ödeme
          durumu, sipariş notu ve hediye notu. Kart numarası bu sitede işlenmez
          ve saklanmaz.
        </li>
        <li>
          Hesap ve güvenlik: şifrenin geri çevrilemez özeti, oturum kaydı, giriş
          denemeleri.
        </li>
        <li>
          Site kullanımı: sepet ve istek listesi içeriği, ürün değerlendirmeleri
          ve soruları, “Gelince haber ver” için bıraktığınız e-posta, çerez
          tercihi; izin verirseniz ziyaret ölçümü.
        </li>
      </ul>

      <LegalHeading>3. Toplama yöntemi</LegalHeading>
      <p>
        Veriler; sipariş, üyelik, adres, değerlendirme ve soru formlarına
        yazdıklarınızdan, sepet ve oturum çerezlerinden ve izin verdiyseniz
        ölçüm çerezlerinden, elektronik ortamda ve kısmen otomatik yollarla
        toplanır.
      </p>

      <LegalHeading>4. Amaçlar ve hukuki sebepler</LegalHeading>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Siparişi kurmak, hazırlamak, teslim etmek, cayma ve iade taleplerini
          yürütmek, hesabınızı yönetmek: sözleşmenin kurulması ve ifası (KVKK
          m.5/2-c).
        </li>
        <li>
          Hediye notu: yazdığınız notu siparişinize eklemek amacıyla işlenir.
          Hukuki sebep: sözleşmenin ifası (m.5/2-c).
        </li>
        <li>
          “Gelince haber ver” e-postası: o ürün yeniden stoğa girdiğinde size
          haber vermek amacıyla işlenir. Hukuki sebep: formu gönderip
          e-postadaki bağlantıyla onayladığınız açık rıza (m.5/1). Bildirim
          gönderilince adres silinir; rızanızı daha önce geri almak için 8.
          bölümdeki yolla bize başvurabilirsiniz.
        </li>
        <li>
          Fatura, muhasebe ve tüketici mevzuatından doğan kayıtları tutmak,
          yetkili kurumların taleplerini karşılamak: hukuki yükümlülük
          (m.5/2-ç).
        </li>
        <li>
          Hesap güvenliği, giriş denemelerini sınırlamak ve kötüye kullanımı
          önlemek: meşru menfaat (m.5/2-f); uyuşmazlıklarda hakların korunması
          (m.5/2-e).
        </li>
        <li>
          Değerlendirme ve soruları ürün sayfasında yayımlamak: sizin
          alenileştirdiğiniz veriler (m.5/2-d).
        </li>
        <li>
          Analitik ve reklam ölçümü: yalnızca çerez bildiriminde verdiğiniz açık
          rıza (m.5/1). Rızanızı sayfa altındaki “Çerez tercihi” bağlantısıyla
          istediğiniz an geri alabilirsiniz.
        </li>
      </ul>

      <LegalHeading>5. Aktarım</LegalHeading>
      <p>
        Veriler satılmaz. Yalnızca amaç için gerekli olan kısmı şu alıcılara
        aktarılır:
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Kargo şirketi: teslimat için ad soyad, telefon ve adres.</li>
        <li>
          Ödeme kuruluşu (iyzico): kartlı ödeme açıldığında, ödemeyi
          gerçekleştirmek için gereken alıcı ve tutar bilgisi.
        </li>
        <li>
          E-posta gönderim, barındırma ve veritabanı hizmeti sağlayıcıları:
          şifre sıfırlama ve stok bildirimi e-postaları ve sitenin çalışması
          için.
        </li>
        <li>
          Google ve Meta: yalnızca analitik ve reklam çerezlerine izin
          verdiyseniz, ziyaret ölçümü için.
        </li>
        <li>Yetkili kamu kurum ve kuruluşları: yasal talep hâlinde.</li>
      </ul>
      <p>
        Barındırma hizmet sağlayıcıları ile, yalnızca çerez izni verdiyseniz,
        Google ve Meta verileri yurt dışındaki sunucularda işleyebilir. Yurt
        dışına aktarım yalnızca KVKK madde 9&apos;da öngörülen şartlarla
        yapılır.
      </p>

      <LegalHeading>6. Saklama süresi</LegalHeading>
      <p>
        Sipariş ve fatura kayıtları ilgili mevzuatın öngördüğü süre boyunca
        (Türk Ticaret Kanunu uyarınca 10 yıl) saklanır. Hesap verileri hesap
        açık kaldıkça, giriş denemeleri güvenlik için gereken süre kadar
        tutulur. Stok bildirimi için bırakılan e-posta, bildirim gönderilince
        silinir; 7 gün içinde onaylanmayan istekler de silinir. Süresi dolan
        veriler silinir, yok edilir veya anonim hâle getirilir.
      </p>

      <LegalHeading>7. Haklarınız (KVKK m.11)</LegalHeading>
      <p>Veri sorumlusuna başvurarak şunları isteyebilirsiniz:</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Kişisel verinizin işlenip işlenmediğini öğrenmek ve bilgi istemek.
        </li>
        <li>
          İşlenme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenmek.
        </li>
        <li>
          Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilmek.
        </li>
        <li>
          Eksik veya yanlış işlenmişse düzeltilmesini, şartları oluşmuşsa
          silinmesini veya yok edilmesini ve bu işlemlerin aktarılan kişilere
          bildirilmesini istemek.
        </li>
        <li>
          Yalnızca otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir
          sonuç çıkmasına itiraz etmek.
        </li>
        <li>
          Kanuna aykırı işleme nedeniyle zarara uğrarsanız zararın giderilmesini
          talep etmek.
        </li>
      </ul>

      <LegalHeading>8. Başvuru</LegalHeading>
      <p>
        Başvurunuzu, kimliğinizi doğrulayan bilgilerle birlikte yazılı olarak
        merkez adresine, KEP adresine ya da sistemimizde kayıtlı e-posta
        adresinizden {profile.email} adresine iletebilirsiniz. Başvurular en geç
        30 gün içinde ücretsiz yanıtlanır. İletişim bilgilerinin tamamı{" "}
        <Link href="/iletisim" className="text-coffee underline">
          iletişim sayfasındadır
        </Link>
        . Çerez ve güvenlik uygulamaları{" "}
        <Link href="/gizlilik" className="text-coffee underline">
          gizlilik politikasında
        </Link>{" "}
        anlatılır.
      </p>
    </LegalPage>
  );
}
