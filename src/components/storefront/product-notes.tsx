"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { ProductFact } from "@/components/storefront/product-feedback";

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="m6 9 6 6 6-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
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
  defaultOpen = false,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-[#eadfd3]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center gap-3 py-3 text-left text-xs font-medium text-[#3f2e27] lg:py-3.5 lg:text-sm"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f3e6d6] text-[#8c6239]">
          {icon}
        </span>
        <span className="flex-1">{title}</span>
        <span
          className={`text-[#8c6239] transition-transform duration-500 ease-out motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        >
          <Chevron />
        </span>
      </button>
      <div
        className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden">
          <div
            className={`pb-3 pl-6 text-xs leading-5 text-muted transition-opacity duration-500 ease-out motion-reduce:transition-none lg:pb-4 lg:pl-8 lg:text-sm lg:leading-6 ${open ? "opacity-100" : "opacity-0"}`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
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
  personalised = false,
}: {
  measures: ProductFact[];
  features: ProductFact[];
  description: string;
  personalised?: boolean;
}) {
  return (
    <div className="mt-5 border-t border-[#eadfd3]">
      <Note
        title="Ürün Ölçüleri"
        defaultOpen={measures.length > 0}
        icon={
          <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
            <path
              d="M4 7.5h16M4 16.5h16M8 7.5v9M12 7.5v5M16 7.5v9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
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
              strokeWidth="1.9"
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
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <circle cx="7" cy="17.6" r="1.35" fill="currentColor" />
            <circle cx="16.5" cy="17.6" r="1.35" fill="currentColor" />
          </svg>
        }
      >
        Türkiye içi teslimat, kargoya verildikten sonra genellikle 3 ile 10 iş
        günü sürer.{" "}
        {personalised
          ? "Bu ürün adınız veya kişisel bilginizle size özel üretildiği için, özel ölçülü ürünlerde olduğu gibi cayma hakkı yoktur; ayıplı ürün haklarınız saklıdır."
          : "Standart ölçüyle stoktan gönderilen üründe teslimattan itibaren 14 gün cayma hakkınız vardır; kendi ölçünüzle size özel kesilen üründe cayma hakkı yoktur."}{" "}
        Ayıplı veya hasarlı
        ürünü fotoğrafla bildirdiğinizde onarım, değişim, bedel indirimi ya da
        iade seçeneklerinden birini seçebilirsiniz.{" "}
        <Link href="/teslimat-iade" className="text-coffee underline">
          Teslimat ve iade şartları
        </Link>
      </Note>
    </div>
  );
}
