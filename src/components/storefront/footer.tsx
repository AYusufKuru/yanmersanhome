import Link from "next/link";
import { ConsentReset } from "@/components/storefront/cookie-consent";
import { PaymentMarks } from "@/components/storefront/payment-marks";
import { seller } from "@/lib/seller";

const companyLinks = [
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/iletisim", label: "İletişim" },
  { href: "/teslimat-iade", label: "Teslimat ve iade şartları" },
];

const legalLinks = [
  { href: "/gizlilik", label: "Gizlilik politikası" },
  { href: "/kvkk", label: "KVKK aydınlatma metni" },
  { href: "/on-bilgilendirme", label: "Ön bilgilendirme formu" },
  { href: "/mesafeli-satis", label: "Mesafeli satış sözleşmesi" },
];

const heading = "text-xs tracking-[0.18em] text-latte uppercase";
const list = "mt-4 space-y-2.5";
const link = "text-sm text-cream transition-colors hover:text-background";

function LinkColumn({
  title,
  links,
  children,
}: {
  title: string;
  links: { href: string; label: string }[];
  children?: React.ReactNode;
}) {
  return (
    <nav aria-label={title}>
      <p className={heading}>{title}</p>
      <ul className={list}>
        {links.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className={link}>
              {item.label}
            </Link>
          </li>
        ))}
        {children}
      </ul>
    </nav>
  );
}

export function Footer({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  return (
    <footer className="bg-espresso text-background">
      <div className="mx-auto max-w-7xl px-5 sm:px-6">
        <div className="grid gap-10 py-14 sm:grid-cols-2 md:py-16 lg:grid-cols-4">
          <div>
            <p className="font-display text-3xl">Yanmersanhome</p>
            <p className="mt-3 max-w-xs text-sm leading-6 text-cream">
              Mermer, ahşap ve kişisel ürünler. Evde uzun süre kalan, sade
              parçalar.
            </p>
          </div>
          <LinkColumn
            title="Bölümler"
            links={[
              ...categories.map((category) => ({
                href: `/kategori/${category.slug}`,
                label: category.name,
              })),
              { href: "/nisan-tepsisi", label: "Nişan tepsisi" },
            ]}
          />
          <LinkColumn title="Kurumsal" links={companyLinks} />
          <LinkColumn title="Yasal" links={legalLinks}>
            <li>
              <ConsentReset className={link} />
            </li>
          </LinkColumn>
        </div>
        <div className="flex flex-col gap-6 border-t border-cream/15 py-8 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 text-sm">
            <address className="max-w-md text-sm leading-6 text-cream not-italic">
              {seller.address}
            </address>
            <p className="flex flex-wrap gap-x-4 gap-y-1">
              <a href={seller.phoneHref} className={link}>
                {seller.phone}
              </a>
              <a href={`mailto:${seller.email}`} className={link}>
                {seller.email}
              </a>
              <a
                href={`https://www.instagram.com/${seller.instagram}/`}
                target="_blank"
                rel="noopener noreferrer"
                className={link}
              >
                Instagram @{seller.instagram}
              </a>
            </p>
            <p className="text-xs text-latte">
              © Yanmersanhome. Tüm hakları saklıdır.
            </p>
          </div>
          <PaymentMarks tone="dark" />
        </div>
      </div>
    </footer>
  );
}
