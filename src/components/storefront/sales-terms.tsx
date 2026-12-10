import { LegalHeading } from "@/components/storefront/legal-page";
import { formatPrice } from "@/lib/format";
import {
  paymentSentence,
  shippingSentence,
  type SellerProfile,
} from "@/lib/legal-identity";

/**
 * Price, payment, delivery, withdrawal, return and security terms. One source
 * for ön bilgilendirme, mesafeli satış and teslimat-iade so they cannot drift
 * apart. Keep in line with the checkout and order flow in src/lib.
 */
export function SalesTerms({ profile }: { profile: SellerProfile }) {
  return (
    <>
      <LegalHeading>Fiyat, para birimi ve ödeme</LegalHeading>
      <p>
        Fiyatlar Türk lirası (TL) cinsindendir ve KDV dahildir. Ürünün adı,
        ölçüsü, adedi, birim ve toplam fiyatı, varsa indirim ve kargo bedeli
        ödeme adımındaki sipariş özetinde gösterilir; bu özet sözleşmenin
        parçasıdır. {shippingSentence(profile)} {paymentSentence()}
      </p>

      <LegalHeading>Satış kısıtları</LegalHeading>
      <p>
        Satış yalnızca Türkiye içindeki teslimat adreslerine yapılır ve stokla
        sınırlıdır; stokta olmayan ürün siparişe eklenemez.
        {profile.minOrderAmount
          ? ` En düşük sipariş tutarı, indirimden önce ${formatPrice(profile.minOrderAmount)}.`
          : ""}{" "}
        Ödemesi alınmayan sipariş kaydı satış doğurmaz ve stoktan düşülmez.
      </p>

      <LegalHeading>Teslimat</LegalHeading>
      <p>
        Sipariş, ödeme onaylandıktan sonra hazırlanır ve sipariş formundaki
        adrese kargo ile gönderilir. Kargoya teslimden sonra teslimat genellikle
        3 ile 10 iş günü sürer; her durumda sipariş tarihinden itibaren yasal
        süre olan 30 günü aşmaz. Bu süre aşılırsa sözleşmeyi feshedebilirsiniz.
        Adreste bulunulamadığı için satıcıya dönen gönderinin yeniden gönderim
        bedeli alıcıya aittir.
      </p>

      <LegalHeading>Cayma hakkı</LegalHeading>
      <p>Cayma hakkı, ürünün nasıl sipariş edildiğine göre değişir:</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Hazır ürünler:</strong> Ürün sayfasındaki standart ölçüyle
          sipariş edilen ve stoktan gönderilen ürünlerde 14 gün cayma hakkınız
          vardır.
        </li>
        <li>
          <strong>Özel ölçülü ürünler:</strong> “Kendi ölçünüz” alanına standart
          ölçüden farklı bir en veya boy girdiğiniz ürün, siparişinizden sonra
          size özel kesilir. Mesafeli Sözleşmeler Yönetmeliği madde 15/1-ç
          uyarınca bu üründe cayma hakkı yoktur. Bu satırlar sepette ve sipariş
          özetinde “Özel ölçü” notuyla gösterilir.
        </li>
        <li>
          <strong>Kişiye özel ürünler:</strong> Adında “Kişiye özel” geçen,
          sizin adınız veya kişisel bilginizle üretilen üründe de, özel ölçülü
          ürünlerde olduğu gibi, Mesafeli Sözleşmeler Yönetmeliği madde 15/1-ç
          uyarınca cayma hakkı yoktur; ayıplı ürün haklarınız saklıdır.
        </li>
      </ul>
      <p>
        Hazır ürünü teslim aldığınız günden itibaren 14 gün içinde, gerekçe
        göstermeden ve cezai şart ödemeden cayma hakkınızı kullanabilirsiniz.
        Bunun için süre dolmadan {profile.email} adresine sipariş numaranızla
        birlikte açık bir bildirim göndermeniz yeterlidir. Bildirimden sonra
        ürünü 10 gün içinde, satıcının e-postayla ileteceği iade kodu ve adresle
        kargoya verin; bu kodla gönderilen iadenin kargo bedeli satıcıya aittir.
      </p>
      <p className="font-medium text-espresso">İade adım adım:</p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          Teslimattan sonraki 14 gün içinde {profile.email} adresine sipariş
          numaranızla cayma bildiriminizi yazın.
        </li>
        <li>Size e-postayla iade kargo kodu ve gönderim adresi iletilir.</li>
        <li>
          Ürünü ambalajıyla paketleyip 10 gün içinde bu kodla kargoya verin;
          iade kargo bedelini siz ödemezsiniz.
        </li>
        <li>
          Bildiriminiz bize ulaştıktan sonra en geç 14 gün içinde ödediğiniz
          tutar, kargo bedeli dahil kartınıza iade edilir.
        </li>
      </ol>
      <p>
        Ürün, olağan kullanım dışında yıpratılmadan, varsa ambalajı ve
        parçalarıyla gönderilmelidir. Olağan kullanım dışındaki değer kaybından
        alıcı sorumludur.
      </p>
      <p>Aşağıdaki ürünlerde cayma hakkı kullanılamaz:</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Yukarıda anlatılan özel ölçülü ve kişiye özel ürünler.</li>
        <li>
          Teslimden sonra koruyucu ambalajı açılmış ve iadesi sağlık ve hijyen
          açısından uygun olmayan ürünler.
        </li>
        <li>
          Mesafeli Sözleşmeler Yönetmeliği madde 15&apos;te sayılan diğer
          durumlar.
        </li>
      </ul>

      <LegalHeading>Bedel iadesi</LegalHeading>
      <p>
        Cayma bildiriminiz satıcıya ulaştıktan sonra en geç 14 gün içinde, kargo
        bedeli dahil ödediğiniz tutar, ödemede kullandığınız yöntemle ve
        masrafsız iade edilir. Satıcı, ürün kendisine ulaşana veya kargoya
        verildiğini belgeleyene kadar iadeyi bekletebilir. Tutarın kartınıza
        yansıma süresi bankanıza bağlıdır.
      </p>

      <LegalHeading>Ayıplı ve hasarlı ürün</LegalHeading>
      <p>
        Kargo paketi hasarlıysa teslim sırasında kargo görevlisine tutanak
        tutturmanızı öneririz. Ürün ayıplı veya eksik çıkarsa fotoğrafla
        birlikte {profile.email} adresine yazın. 6502 sayılı Kanun madde 11
        uyarınca, özel ölçülü ve kişiye özel ürünler dahil, sözleşmeden dönme,
        ayıp oranında bedel indirimi, ücretsiz onarım veya ayıpsız benzeriyle
        değişim haklarından birini seçebilirsiniz. Ayıplı ürünün gönderim bedeli
        satıcıya aittir. Ayıptan doğan sorumluluk, teslimden itibaren iki yıllık
        zamanaşımına tabidir.
      </p>

      <LegalHeading>İşlem güvenliği</LegalHeading>
      <p>
        Site ve ödeme sayfası SSL sertifikasıyla şifrelenir. Kart bilgileri bu
        sitede istenmez ve saklanmaz; kartlı ödeme, lisanslı ödeme kuruluşunun
        sayfasında işlenir. Şifreniz geri çevrilemez biçimde saklanır ve oturum
        çerezleri tarayıcı betiklerine kapalıdır.
      </p>

      <LegalHeading>Şikâyet ve uyuşmazlık</LegalHeading>
      <p>
        Şikâyetlerinizi {profile.email} adresine iletebilirsiniz.
        Uyuşmazlıklarda, Ticaret Bakanlığının her yıl ilan ettiği parasal
        sınırlar içinde yerleşim yerinizdeki veya işlemin yapıldığı yerdeki
        tüketici hakem heyetine, bu sınırların üstünde tüketici mahkemesine
        başvurabilirsiniz.
      </p>
    </>
  );
}
