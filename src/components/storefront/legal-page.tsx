import type { ReactNode } from "react";
import type { SellerProfile } from "@/lib/legal-identity";

export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="legal-panel rounded-[2rem] px-6 py-10 sm:px-10 sm:py-14">
        <h1 className="font-display text-4xl text-espresso">{title}</h1>
        <div className="mt-8 space-y-4 text-base leading-7 text-espresso">
          {children}
        </div>
      </div>
    </article>
  );
}

export function LegalHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-display pt-4 text-2xl text-espresso">{children}</h2>
  );
}

/** Facts not entered yet are left out rather than shown as placeholders. */
function Fact({ label, value }: { label: string; value: ReactNode }) {
  if (value === null || value === undefined) return null;
  return (
    <div className="grid gap-1 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-espresso">{value}</dd>
    </div>
  );
}

/** Seller identity as required on İletişim and in the contracts. */
export function SellerFacts({
  profile,
  full = false,
}: {
  profile: SellerProfile;
  /** Adds KEP, trademark and chamber details (İletişim page). */
  full?: boolean;
}) {
  return (
    <dl className="grid gap-3 rounded-2xl border border-line bg-card p-5">
      <Fact label="Ticaret unvanı" value={profile.legalName} />
      <Fact label="İşletme adı" value={profile.brand} />
      <Fact label="MERSİS numarası" value={profile.mersisNo} />
      <Fact
        label="Vergi dairesi ve no"
        value={
          profile.taxOffice && profile.taxNumber
            ? `${profile.taxOffice} · ${profile.taxNumber}`
            : null
        }
      />
      <Fact label="Adres" value={profile.address} />
      {full ? <Fact label="KEP adresi" value={profile.kepAddress} /> : null}
      <Fact
        label="E-posta"
        value={
          <a className="text-coffee underline" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
        }
      />
      <Fact
        label="Telefon"
        value={
          profile.phone ? (
            <a
              className="text-coffee underline"
              href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
            >
              {profile.phone}
            </a>
          ) : null
        }
      />
      {full ? (
        <>
          <Fact label="Tescilli marka" value={profile.tradeMark} />
          <Fact label="Meslek odası" value={profile.chamber} />
          <Fact
            label="Meslek davranış kuralları"
            value={
              profile.chamberRulesUrl ? (
                <a
                  className="text-coffee underline"
                  href={profile.chamberRulesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Meslek odasının sitesinde
                </a>
              ) : null
            }
          />
        </>
      ) : null}
    </dl>
  );
}
