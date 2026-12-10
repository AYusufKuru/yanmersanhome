import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LegalHeading, LegalPage } from "@/components/storefront/legal-page";
import { pageMetadata } from "@/lib/seo";
import { seller } from "@/lib/seller";

export const metadata: Metadata = pageMetadata({
  title: "İletişim",
  description:
    "Yanmersanhome iletişim bilgileri: adres, telefon, e-posta ve Instagram hesabı.",
  path: "/iletisim",
});

const contact = seller;

function ContactFact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-espresso">{value}</dd>
    </div>
  );
}

export default function ContactPage() {
  return (
    <LegalPage title="İletişim">
      <p>
        Sipariş, teslimat, iade ve kişisel verilerle ilgili her soru için
        aşağıdaki kanallardan bize ulaşabilirsiniz.
      </p>
      <dl className="grid gap-3 rounded-2xl border border-line bg-card p-5">
        <ContactFact label="Adres" value={contact.address} />
        <ContactFact
          label="Telefon"
          value={
            <a className="text-coffee underline" href={contact.phoneHref}>
              {contact.phone}
            </a>
          }
        />
        <ContactFact
          label="E-posta"
          value={
            <a
              className="text-coffee underline"
              href={`mailto:${contact.email}`}
            >
              {contact.email}
            </a>
          }
        />
        <ContactFact
          label="Instagram"
          value={
            <a
              className="text-coffee underline"
              href={`https://www.instagram.com/${contact.instagram}/`}
              target="_blank"
              rel="noopener noreferrer"
            >
              @{contact.instagram}
            </a>
          }
        />
      </dl>
      <LegalHeading>Başvuru ve şikâyet</LegalHeading>
      <p>
        Sipariş sorunlarında telefonla, e-postayla ya da Instagram üzerinden
        yazarak bize ulaşın; sipariş numaranızı paylaşmanız işlemi hızlandırır.
        Cayma ve iade adımları{" "}
        <Link href="/teslimat-iade" className="text-coffee underline">
          teslimat ve iade şartlarında
        </Link>
        , kişisel veri başvuruları{" "}
        <Link href="/kvkk" className="text-coffee underline">
          KVKK aydınlatma metninde
        </Link>{" "}
        anlatılır. Uyuşmazlıklarda, Ticaret Bakanlığının her yıl belirlediği
        parasal sınırlar içinde tüketici hakem heyetlerine, bu sınırların
        üstünde tüketici mahkemelerine başvurabilirsiniz.
      </p>
    </LegalPage>
  );
}
