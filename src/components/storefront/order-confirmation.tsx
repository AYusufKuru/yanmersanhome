import type { ReactNode } from "react";
import Link from "next/link";
import { capitalizeFirst, formatPersonName, formatPrice } from "@/lib/format";

export type ConfirmedOrder = {
  number: string;
  total: { toString(): string };
  /** The order belongs to a signed-up customer (has an account to go to). */
  hasAccount: boolean;
  token: string;
  email: string;
  fullName: string;
  city: string;
  district: string;
  addressLine: string;
  postalCode: string | null;
  billingName: string | null;
  billingCity: string | null;
  billingDistrict: string | null;
  billingAddressLine: string | null;
  billingPostalCode: string | null;
  invoiceType: "INDIVIDUAL" | "COMPANY";
  companyName: string | null;
  taxNumber: string | null;
  taxOffice: string | null;
};

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7">
      <path
        d="m5 12.5 4.5 4.5L19 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Row({ label, children }: { label: string; children: string }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[8.5rem_1fr] sm:gap-3">
      <dt className="text-sm text-espresso/60">{label}</dt>
      <dd className="text-sm leading-6 break-words text-espresso">
        {children}
      </dd>
    </div>
  );
}

function addressText(
  line: string,
  district: string,
  city: string,
  postalCode: string | null,
) {
  return `${capitalizeFirst(line)}, ${formatPersonName(district)} / ${formatPersonName(city)}${
    postalCode ? ` ${postalCode}` : ""
  }`;
}

/** Shown once an order is paid: number, amount and invoice details. */
export function OrderConfirmation({ order }: { order: ConfirmedOrder }) {
  const separateBilling = Boolean(order.billingAddressLine);
  const company = order.invoiceType === "COMPANY";
  const billingAddress = separateBilling
    ? addressText(
        order.billingAddressLine ?? "",
        order.billingDistrict ?? "",
        order.billingCity ?? "",
        order.billingPostalCode,
      )
    : addressText(
        order.addressLine,
        order.district,
        order.city,
        order.postalCode,
      );
  const billedTo = formatPersonName(
    (separateBilling && order.billingName) || order.fullName,
  );

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="surface-panel rounded-3xl border border-line p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-success/15 text-success">
            <CheckIcon />
          </span>
          <p className="mt-4 text-xs tracking-[0.18em] text-coffee uppercase">
            Sipariş alındı
          </p>
          <h1 className="font-display mt-2 text-3xl text-espresso sm:text-4xl">
            Teşekkürler, siparişiniz alındı
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-6 text-espresso/75">
            Ödemeniz alındı ve siparişiniz hazırlanmak üzere sıraya alındı.
            Sipariş özeti {order.email} adresine gönderildi.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-line bg-card px-4 py-3">
            <p className="text-xs text-espresso/60">Sipariş numarası</p>
            <p className="font-display mt-1 text-base whitespace-nowrap text-espresso sm:text-xl">
              {order.number}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-card px-4 py-3">
            <p className="text-xs text-espresso/60">Ödenen tutar</p>
            <p className="font-display mt-1 text-xl text-espresso">
              {formatPrice(Number(order.total.toString()))}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-card px-4 py-4">
          <h2 className="font-display text-lg text-espresso">
            Fatura bilgileri
          </h2>
          <dl className="mt-3 space-y-2.5">
            <Row label="Fatura türü">{company ? "Kurumsal" : "Bireysel"}</Row>
            {company ? (
              <>
                <Row label="Firma">{order.companyName ?? ""}</Row>
                <Row label="Vergi no">{order.taxNumber ?? ""}</Row>
                <Row label="Vergi dairesi">{order.taxOffice ?? ""}</Row>
              </>
            ) : (
              <Row label="Ad soyad">{billedTo}</Row>
            )}
            <Row label="Fatura adresi">{billingAddress}</Row>
          </dl>
          {!separateBilling ? (
            <p className="mt-3 text-xs text-espresso/55">
              Fatura adresi teslimat adresiyle aynı.
            </p>
          ) : null}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href={order.hasAccount ? "/hesap" : `/siparis/${order.token}`}
            className="inline-flex h-12 items-center justify-center rounded-full bg-coffee px-5 text-sm text-background transition hover:bg-espresso"
          >
            {order.hasAccount ? "Siparişlerime git" : "Sipariş detayını gör"}
          </Link>
          <Link
            href="/"
            className="inline-flex h-12 items-center justify-center rounded-full border border-line px-5 text-sm text-espresso transition hover:border-coffee hover:text-coffee"
          >
            Ana sayfaya dön
          </Link>
        </div>
      </div>
    </section>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7">
      <path
        d="M12 7.5v6M12 16.8v.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Shown when the card step failed: nothing was charged, try again. */
export function PaymentFailed({
  number,
  total,
  retry,
}: {
  number: string;
  total: { toString(): string };
  /** The pay-again form (client component). */
  retry: ReactNode;
}) {
  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="surface-panel rounded-3xl border border-line p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-danger/10 text-danger">
            <AlertIcon />
          </span>
          <p className="mt-4 text-xs tracking-[0.18em] text-danger uppercase">
            Ödeme alınamadı
          </p>
          <h1 className="font-display mt-2 text-3xl text-espresso sm:text-4xl">
            Bir sorun oluştu
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-6 text-espresso/75">
            Ödemeniz tamamlanamadı ve kartınızdan para çekilmedi. Sepetinizdeki
            ürünler duruyor; tekrar deneyebilirsiniz.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between rounded-2xl border border-line bg-card px-4 py-3">
          <p className="text-sm text-espresso/60">Ödenecek tutar</p>
          <p className="font-display text-xl text-espresso">
            {formatPrice(Number(total.toString()))}
          </p>
        </div>
        <p className="sr-only">Deneme numarası {number}</p>

        {retry}

        <Link
          href="/sepet"
          className="mt-3 inline-flex h-12 w-full items-center justify-center rounded-full border border-line px-5 text-sm text-espresso transition hover:border-coffee hover:text-coffee"
        >
          Sepete dön
        </Link>
      </div>
    </section>
  );
}
