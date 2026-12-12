import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ProductGrid } from "@/components/storefront/product-grid";
import { JsonLd } from "@/components/storefront/json-ld";
import { topicProducts } from "@/lib/catalog";
import { isPersonalised } from "@/lib/personalised";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

const path = "/nisan-tepsisi";
const heading = "Nişan tepsisi ve söz tepsisi modelleri";

export const metadata: Metadata = pageMetadata({
  title: {
    absolute: "Nişan Tepsisi | Kişiye Özel Söz ve Nişan Tepsisi Modelleri",
  },
  description:
    "Porselen taştan söz ve nişan tepsisi modelleri: gold ve gümüş kulplu tepsiler, damat kahvesi tepsili setler, isim ve tarih işlemeli kişiye özel seçenekler.",
  path,
});

export const instant = false;

// Every answer below comes from the product pages and the sales terms.
const questions = [
  {
    question: "Nişan tepsisine isim ve tarih yazılabilir mi?",
    answer:
      "Evet, adında “Kişiye Özel” geçen modellerde. Sipariş sırasında tepsiye işlenmesini istediğiniz isimleri, baş harfleri ve tarihi yazmanız yeterli; yazılar tepsiye işlenmiş olarak hazırlanır.",
  },
  {
    question: "Nişan tepsisinin ölçüsü nedir?",
    answer:
      "Nişan ve söz tepsilerimizin çoğu 30×20 cm, dikdörtgen formdadır; daha küçük modeller de vardır. Tepsi setlerindeki damat kahvesi tepsisi 25×15 cm'dir. Her modelin ölçüsü ürün adında ve kendi sayfasında yazar.",
  },
  {
    question: "Söz nişan tepsi setinde neler var?",
    answer:
      "Setlerde bir nişan tepsisi, bir damat kahvesi tepsisi ve isim ya da baş harf işlenmiş iki porselen yüzük sunumluğu bulunur. Fotoğraflardaki fincan, bardak ve süs aksesuarları sete dahil değildir.",
  },
  {
    question: "Tepsiler hangi malzemeden yapılıyor?",
    answer:
      "Tepsiler gerçek porselen taşından üretilir; kulplar modele göre gold, gümüş, gold boncuklu veya camlıdır. Yüzeyi pürüzsüzdür.",
  },
  {
    question: "Sipariş ne kadar sürede elime ulaşır?",
    answer:
      "Kişiye özel modeller siparişinizdeki yazıyla hazırlanır. Ürün kargoya verildikten sonra teslimat genellikle 1–3 iş günü sürer. Tepsiler kırılmaya karşı özenle paketlenir.",
  },
  {
    question: "Nişan tepsisi nasıl temizlenir?",
    answer:
      "Nemli ve yumuşak bir bezle silmeniz yeterli. Bulaşık makinesinde yıkamayın, aşındırıcı temizlik ürünleri kullanmayın.",
  },
  {
    question: "Kişiye özel nişan tepsisi iade edilebilir mi?",
    answer:
      "İsim veya tarih işlenen ürünler size özel hazırlandığı için cayma hakkı kapsamında değildir; ayıplı veya hasarlı ürünlerde haklarınız saklıdır. Yazısız hazır modeller standart ölçüyle gönderildiğinde 14 gün cayma hakkınız vardır. Ayrıntılar teslimat ve iade şartlarındadır.",
  },
];

export default async function EngagementTrayPage() {
  await connection();
  const products = await topicProducts(["nişan"], ["nisan"]);
  const personal = products.filter((product) =>
    isPersonalised(product.name, product.slug),
  );
  const ready = products.filter(
    (product) => !isPersonalised(product.name, product.slug),
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Ana sayfa",
                item: absoluteUrl("/"),
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Nişan tepsisi",
                item: absoluteUrl(path),
              },
            ],
          },
          ...(products.length > 0
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "CollectionPage",
                  name: heading,
                  url: absoluteUrl(path),
                  inLanguage: "tr-TR",
                  mainEntity: {
                    "@type": "ItemList",
                    itemListElement: products.map((product, index) => ({
                      "@type": "ListItem",
                      position: index + 1,
                      url: absoluteUrl(`/urun/${product.slug}`),
                      name: product.name,
                    })),
                  },
                },
              ]
            : []),
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: questions.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          },
        ]}
      />
      <div className="surface-panel rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
        <nav aria-label="Konum" className="text-sm text-espresso/75">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-espresso hover:underline">
                Ana sayfa
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" className="text-espresso">
              Nişan tepsisi
            </li>
          </ol>
        </nav>
        <h1 className="font-display mt-4 text-4xl text-espresso sm:text-5xl">
          {heading}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-espresso/80">
          Kız isteme, söz ve nişan günü için porselen taştan sunum tepsileri.
          Yüzükleri sunmak, damat kahvesini ikram etmek ve günün hatırasını
          saklamak için sade, gold ve gümüş kulplu modeller. İsterseniz tepsiye
          isimlerinizi ve tarihi işletebilirsiniz.
        </p>

        {personal.length > 0 ? (
          <div className="mt-12">
            <h2 className="text-2xl font-semibold text-espresso">
              Kişiye özel nişan tepsisi ve tepsi setleri
            </h2>
            <p className="mt-3 max-w-2xl text-espresso/80">
              İsimleriniz, baş harfleriniz ve tarihiniz tepsiye işlenir. Yazıyı
              sipariş sırasında belirtirsiniz.
            </p>
            <div className="mt-8">
              <ProductGrid products={personal} showCategory={false} />
            </div>
          </div>
        ) : null}

        {ready.length > 0 ? (
          <div className="mt-14">
            <h2 className="text-2xl font-semibold text-espresso">
              Söz ve nişan sunum tepsileri
            </h2>
            <p className="mt-3 max-w-2xl text-espresso/80">
              Yazısız, hemen kullanıma hazır modeller. Kulp rengine ve modeline
              göre seçebilirsiniz.
            </p>
            <div className="mt-8">
              <ProductGrid products={ready} showCategory={false} />
            </div>
          </div>
        ) : null}

        {products.length === 0 ? (
          <p className="mt-12 text-lg text-espresso/80">
            Nişan tepsisi modelleri şu an yayında değil.{" "}
            <Link href="/kategori/mermer" className="text-coffee underline">
              Mermer ve taş ürünlere
            </Link>{" "}
            göz atabilirsiniz.
          </p>
        ) : null}

        <div className="mt-16 max-w-3xl space-y-4 text-espresso/85">
          <h2 className="text-2xl font-semibold text-espresso">
            Nişan tepsisi seçerken
          </h2>
          <p>
            <strong className="text-espresso">Tek tepsi mi, set mi?</strong>{" "}
            Yalnızca yüzük sunumu için tek bir nişan tepsisi yeterlidir. Damat
            kahvesini de aynı çizgide ikram etmek istiyorsanız nişan tepsisi,
            damat kahvesi tepsisi ve iki yüzük sunumluğundan oluşan söz nişan
            tepsi setini seçebilirsiniz.
          </p>
          <p>
            <strong className="text-espresso">Kulp rengi.</strong> Gold ve gold
            boncuklu kulplar daha parlak, gümüş ve gri tonlar daha sade bir
            görünüm verir. Çiçek, kurdele ve yüzük kutusunun rengine göre seçmek
            kolaylık sağlar.
          </p>
          <p>
            <strong className="text-espresso">İsimli nişan tepsisi.</strong>{" "}
            Kişiye özel modellerde çiftin isimleri ya da baş harfleri ve tarih
            tepsiye işlenir; tören sonrası evde dekoratif olarak kullanılan bir
            hatıraya dönüşür.
          </p>
        </div>

        <div className="mt-16 max-w-3xl">
          <h2 className="text-2xl font-semibold text-espresso">
            Sık sorulan sorular
          </h2>
          <dl className="mt-6 space-y-6">
            {questions.map((item) => (
              <div key={item.question}>
                <dt className="font-semibold text-espresso">{item.question}</dt>
                <dd className="mt-2 leading-7 text-espresso/80">
                  {item.answer}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-espresso/80">
            Teslimat ve iade koşulları için{" "}
            <Link href="/teslimat-iade" className="text-coffee underline">
              teslimat ve iade şartlarına
            </Link>
            , sorularınız için{" "}
            <Link href="/iletisim" className="text-coffee underline">
              iletişim sayfasına
            </Link>{" "}
            bakabilirsiniz.
          </p>
        </div>
      </div>
    </section>
  );
}
