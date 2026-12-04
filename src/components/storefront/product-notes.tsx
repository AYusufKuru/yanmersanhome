import type { ReactNode } from "react";
import Link from "next/link";
import type { ProductFact } from "@/components/storefront/product-feedback";

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="m6 9 6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Note({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="group border-b border-[#eadfd3]">
      <summary className="flex cursor-pointer list-none items-center gap-2 py-2.5 text-xs font-medium text-[#3f2e27] lg:gap-3 lg:py-3.5 lg:text-sm">
        <span className="text-espresso/80">{icon}</span>
        <span className="flex-1">{title}</span>
        <span className="text-muted transition-transform group-open:rotate-180">
          <Chevron />
        </span>
      </summary>
      <div className="pb-3 pl-6 text-xs leading-5 text-muted lg:pb-4 lg:pl-8 lg:text-sm lg:leading-6">{children}</div>
    </details>
  );
}

function Facts({ facts }: { facts: ProductFact[] }) {
  if (facts.length === 0) {
    return null;
  }
  return (
    <dl className="grid gap-2">
      {facts.map((fact) => (
        <div key={`${fact.label}-${fact.value}`} className="flex gap-3">
          <dt className="w-16 shrink-0 text-espresso lg:w-28">{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ProductNotes({
  measures,
  features,
  description,
}: {
  measures: ProductFact[];
  features: ProductFact[];
  description: string;
}) {
  return (
    <div className="mt-5 border-t border-[#eadfd3]">
      <Note
        title="Ürün Ölçüleri"
        icon={
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              d="M4 8h16M4 16h16M8 8v8M12 8v4M16 8v8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        }
      >
        {measures.length > 0 ? (
          <Facts facts={measures} />
        ) : (
          <p>İstediğiniz ölçüde üretim yapılır.</p>
        )}
      </Note>
      <Note
        title="Ürün Özellikleri"
        icon={
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              d="M12 3.8 14.1 8l4.6.6-3.3 3.2.8 4.6L12 14.3 7.8 16.4l.8-4.6L5.3 8.6 9.9 8z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
        }
      >
        {description ? (
          <p className="mb-3 whitespace-pre-line">{description}</p>
        ) : null}
        {features.length > 0 ? (
          <Facts facts={features} />
        ) : description ? null : (
          <p>Bu ürün için ek özellik yok.</p>
        )}
      </Note>
      <Note
        title="Kargo ve İade Koşulları"
        icon={
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              d="M3 7.5h11V16H3zM14 10.5h4.2L20.5 14V16H14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle
              cx="7"
              cy="17.6"
              r="1.3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle
              cx="16.5"
              cy="17.6"
              r="1.3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        }
      >
        Parçalar ömür boyu garanti kapsamındadır. Ayıplı gelen üründe teslimattan
        itibaren 2 gün içinde yazın; onarım, değişim veya bedel iadesi yapılır.
        Türkiye içi teslimat genellikle 3 ile 10 iş günü sürer. Cayma hakkı
        teslimattan itibaren 14 gündür.{" "}
        <Link href="/teslimat-iade" className="text-coffee underline">
          Teslimat ve iade şartları
        </Link>
      </Note>
    </div>
  );
}
