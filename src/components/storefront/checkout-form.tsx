"use client";

import { type ReactNode, useActionState, useState } from "react";
import Link from "next/link";
import { submitOrder, type CheckoutState } from "@/app/(store)/odeme/actions";
import {
  invalidClass,
  useFieldErrors,
} from "@/components/storefront/use-field-errors";
import { provinces } from "@/lib/provinces";

const inputClass = `mt-1.5 h-11 w-full rounded-xl border border-line bg-card px-3.5 text-base text-espresso outline-none focus:border-coffee ${invalidClass}`;
const areaClass = `mt-1.5 w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-base text-espresso outline-none focus:border-coffee ${invalidClass}`;
const labelClass = "text-sm text-espresso";
const sectionTitle = "font-display text-xl text-espresso";

export type CheckoutDefaults = {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  addressLine: string;
  postalCode: string;
};

export type CheckoutAddressOption = CheckoutDefaults & {
  id: string;
  label: string;
};

export function CheckoutForm({
  accountEmail,
  defaults,
  addresses = [],
  testMode,
  summary,
}: {
  accountEmail?: string;
  defaults?: CheckoutDefaults;
  addresses?: CheckoutAddressOption[];
  /** True while PAYMENT_PROVIDER is mock: the next screen is a test payment. */
  testMode: boolean;
  /** Server-rendered cart summary, shown above the final button. */
  summary: ReactNode;
}) {
  // Full page load on purpose: the order URL holds a secret token and must not
  // be seen by analytics that may already be loaded on this page. Navigate from
  // the action itself: the order empties the cart, the page re-renders as
  // "cart empty" and this form unmounts before an effect could run.
  const [state, action, pending] = useActionState(
    async (_previous: CheckoutState, formData: FormData) => {
      // The server ignores the previous state; don't send it back, as it may
      // hold the echoed personal details.
      const next = await submitOrder({}, formData);
      if (next.redirectTo) {
        window.location.assign(next.redirectTo);
      }
      return next;
    },
    {},
  );
  const [company, setCompany] = useState(false);
  // Billing goes to the delivery address unless the buyer unticks this.
  const [billingSame, setBillingSame] = useState(true);
  const [pick, setPick] = useState(0);
  const chosen = addresses[pick];
  // After a server error React resets the form to its default values: use the
  // echoed submission as defaults so typed fields survive, unless the buyer has
  // since picked another saved address.
  const echo =
    state.values && (state.values.addressPick ?? "0") === String(pick)
      ? state.values
      : undefined;
  const values = echo ?? chosen ?? defaults;
  const busy = pending || Boolean(state.redirectTo);
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);
  // The final button stays faded until the contracts are accepted.
  const [accepted, setAccepted] = useState(false);

  return (
    <form
      action={action}
      {...formProps}
      // React resets the form after the action. Text fields come back from
      // their defaults; put the checkboxes and invoice choice back to what the
      // buyer picked so they match the button and the fields shown.
      onReset={(event) => {
        const form = event.currentTarget;
        setTimeout(() => {
          const terms = form.elements.namedItem("acceptTerms");
          if (terms instanceof HTMLInputElement) {
            terms.checked = accepted;
          }
          const same = form.elements.namedItem("billingSame");
          if (same instanceof HTMLInputElement) {
            same.checked = billingSame;
          }
          for (const radio of form.querySelectorAll<HTMLInputElement>(
            'input[name="invoiceType"]',
          )) {
            radio.checked =
              radio.value === (company ? "COMPANY" : "INDIVIDUAL");
          }
        });
      }}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
    >
      <input type="hidden" name="addressPick" value={String(pick)} />
      <datalist id="checkout-iller">
        {provinces.map((province) => (
          <option key={province} value={province} />
        ))}
      </datalist>
      <div className="grid gap-6 rounded-2xl border border-line bg-card p-5 sm:p-7">
        <section className="grid gap-4">
          <h2 className={sectionTitle}>İletişim</h2>
          <label className={labelClass}>
            Ad soyad
            {error("fullName")}
            <input
              key={`name-${chosen?.id ?? "yeni"}`}
              {...field("fullName")}
              minLength={2}
              maxLength={80}
              name="fullName"
              required
              autoComplete="name"
              defaultValue={values?.fullName ?? ""}
              className={inputClass}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Telefon
              {error("phone")}
              <input
                key={`phone-${chosen?.id ?? "yeni"}`}
                {...field("phone")}
                minLength={10}
                maxLength={20}
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                placeholder="05xx"
                defaultValue={values?.phone ?? ""}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              E-posta
              {error("email")}
              <input
                {...field("email")}
                name="email"
                type="email"
                required
                autoComplete="email"
                readOnly={Boolean(accountEmail)}
                defaultValue={accountEmail ?? values?.email ?? ""}
                className={`${inputClass} read-only:text-muted`}
              />
            </label>
          </div>
        </section>

        <section className="grid gap-4 border-t border-line pt-6">
          <h2 className={sectionTitle}>Teslimat adresi</h2>
          {addresses.length > 0 ? (
            <label className={labelClass}>
              Kayıtlı adres
              <select
                className={inputClass}
                value={String(pick)}
                onChange={(event) => setPick(Number(event.target.value))}
              >
                {addresses.map((address, index) => (
                  <option key={address.id} value={index}>
                    {address.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div key={chosen?.id ?? "yeni"} className="grid gap-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <label className={labelClass}>
                Şehir
                {error("city")}
                <input
                  {...field("city")}
                  minLength={2}
                  maxLength={40}
                  name="city"
                  list="checkout-iller"
                  required
                  autoComplete="address-level1"
                  defaultValue={values?.city ?? ""}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                İlçe
                {error("district")}
                <input
                  {...field("district")}
                  minLength={2}
                  maxLength={40}
                  name="district"
                  required
                  autoComplete="address-level2"
                  defaultValue={values?.district ?? ""}
                  className={inputClass}
                />
              </label>
              <label className={`${labelClass} col-span-2 sm:col-span-1`}>
                Posta kodu <span className="text-muted">(isteğe bağlı)</span>
                {error("postalCode")}
                <input
                  {...field("postalCode")}
                  pattern="[0-9]{5}"
                  name="postalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  defaultValue={values?.postalCode ?? ""}
                  className={inputClass}
                />
              </label>
            </div>
            <label className={labelClass}>
              Açık adres
              {error("addressLine")}
              <textarea
                {...field("addressLine")}
                minLength={5}
                maxLength={300}
                name="addressLine"
                required
                rows={2}
                autoComplete="street-address"
                placeholder="Mahalle, sokak, bina ve daire no"
                defaultValue={values?.addressLine ?? ""}
                className={areaClass}
              />
            </label>
          </div>
          {accountEmail ? (
            <label className="flex items-center gap-3 text-sm text-espresso">
              <input
                name="saveAddress"
                type="checkbox"
                defaultChecked={echo?.saveAddress === "on"}
                className="h-4 w-4"
              />
              Adresi hesabıma kaydet
            </label>
          ) : null}
        </section>

        <section className="grid gap-4 border-t border-line pt-6">
          <h2 className={sectionTitle}>Fatura adresi</h2>
          <div role="group" aria-label="Fatura türü" className="flex gap-2">
            {(
              [
                ["INDIVIDUAL", "Bireysel"],
                ["COMPANY", "Kurumsal"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className="cursor-pointer rounded-full border border-line bg-card px-5 py-2 text-sm text-espresso has-checked:border-coffee has-checked:bg-coffee has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-coffee"
              >
                <input
                  type="radio"
                  name="invoiceType"
                  value={value}
                  checked={company === (value === "COMPANY")}
                  onChange={() => setCompany(value === "COMPANY")}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
          {company ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <label className={`${labelClass} sm:col-span-3`}>
                Ünvan
                {error("companyName")}
                <input
                  {...field("companyName")}
                  minLength={2}
                  maxLength={120}
                  name="companyName"
                  required
                  defaultValue={echo?.companyName ?? ""}
                  className={inputClass}
                />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Vergi dairesi
                {error("taxOffice")}
                <input
                  {...field("taxOffice")}
                  minLength={2}
                  maxLength={80}
                  name="taxOffice"
                  required
                  defaultValue={echo?.taxOffice ?? ""}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Vergi numarası
                {error("taxNumber")}
                <input
                  {...field("taxNumber")}
                  pattern="[0-9]{10,11}"
                  name="taxNumber"
                  required
                  inputMode="numeric"
                  defaultValue={echo?.taxNumber ?? ""}
                  className={inputClass}
                />
              </label>
            </div>
          ) : (
            <>
              <input type="hidden" name="companyName" value="" />
              <input type="hidden" name="taxNumber" value="" />
              <input type="hidden" name="taxOffice" value="" />
            </>
          )}
          <label className="flex items-center gap-3 text-sm text-espresso">
            <input
              name="billingSame"
              type="checkbox"
              checked={billingSame}
              onChange={(event) => setBillingSame(event.target.checked)}
              className="h-4 w-4 accent-[var(--color-coffee)]"
            />
            Fatura adresi teslimat adresiyle aynı
          </label>
          {billingSame ? null : (
            <div className="grid gap-4 rounded-xl border border-line p-4">
              <input type="hidden" name="billingSeparate" value="on" />
              <label className={labelClass}>
                {company ? "Yetkili ad soyad" : "Ad soyad"}
                {error("billingName")}
                <input
                  {...field("billingName")}
                  minLength={2}
                  maxLength={80}
                  name="billingName"
                  required
                  autoComplete="billing name"
                  defaultValue={echo?.billingName ?? ""}
                  className={inputClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <label className={labelClass}>
                  Şehir
                  {error("billingCity")}
                  <input
                    {...field("billingCity")}
                    minLength={2}
                    maxLength={40}
                    name="billingCity"
                    list="checkout-iller"
                    required
                    autoComplete="billing address-level1"
                    defaultValue={echo?.billingCity ?? ""}
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  İlçe
                  {error("billingDistrict")}
                  <input
                    {...field("billingDistrict")}
                    minLength={2}
                    maxLength={40}
                    name="billingDistrict"
                    required
                    autoComplete="billing address-level2"
                    defaultValue={echo?.billingDistrict ?? ""}
                    className={inputClass}
                  />
                </label>
                <label className={`${labelClass} col-span-2 sm:col-span-1`}>
                  Posta kodu <span className="text-muted">(isteğe bağlı)</span>
                  {error("billingPostalCode")}
                  <input
                    {...field("billingPostalCode")}
                    pattern="[0-9]{5}"
                    name="billingPostalCode"
                    inputMode="numeric"
                    autoComplete="billing postal-code"
                    defaultValue={echo?.billingPostalCode ?? ""}
                    className={inputClass}
                  />
                </label>
              </div>
              <label className={labelClass}>
                Açık adres
                {error("billingAddressLine")}
                <textarea
                  {...field("billingAddressLine")}
                  minLength={5}
                  maxLength={300}
                  name="billingAddressLine"
                  required
                  rows={2}
                  autoComplete="billing street-address"
                  placeholder="Mahalle, sokak, bina ve daire no"
                  defaultValue={echo?.billingAddressLine ?? ""}
                  className={areaClass}
                />
              </label>
            </div>
          )}
        </section>

        <details
          open={Boolean(echo?.note || echo?.giftNote)}
          className="group rounded-2xl border border-dashed border-coffee/60 bg-[#f3e6d6]/70 p-4 sm:p-5"
        >
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-3 sm:flex-nowrap [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-coffee text-background"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                <path
                  d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7Zm0 0c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="min-w-0 flex-1 basis-[calc(100%-3.75rem)] sm:basis-auto">
              <span className="font-display block text-lg text-espresso">
                Hediye mi gönderiyorsunuz?
              </span>
              <span className="block text-sm leading-5 text-muted">
                Pakete el yazısı not kartı ekleyelim ya da siparişiniz için bize
                not bırakın.
              </span>
            </span>
            <span className="ml-15 shrink-0 rounded-full bg-coffee px-4 py-2 text-sm text-background group-open:hidden sm:ml-0">
              Not ekle
            </span>
            <span className="ml-15 hidden shrink-0 rounded-full border border-coffee px-4 py-2 text-sm text-coffee group-open:inline sm:ml-0">
              Kapat
            </span>
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Sipariş notu
              {error("note")}
              <textarea
                {...field("note")}
                maxLength={500}
                name="note"
                rows={3}
                defaultValue={echo?.note ?? ""}
                className={areaClass}
              />
            </label>
            <label className={labelClass}>
              Hediye notu
              {error("giftNote")}
              <textarea
                {...field("giftNote")}
                name="giftNote"
                rows={3}
                maxLength={200}
                defaultValue={echo?.giftNote ?? ""}
                placeholder="Pakete eklenecek kartın metni"
                className={areaClass}
              />
              <span className="mt-1 block text-xs text-muted">
                Fiyat bilgisi pakete konmaz; fatura e-posta ile gönderilir.
              </span>
            </label>
          </div>
        </details>
      </div>

      <aside className="grid gap-5 rounded-2xl border border-line bg-card p-5 sm:p-6 lg:sticky lg:top-24">
        {summary}
        <label className="flex items-start gap-3 text-sm leading-6 text-espresso">
          <input
            name="acceptTerms"
            type="checkbox"
            required
            checked={accepted}
            onChange={(event) => setAccepted(event.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-coffee)]"
          />
          <span>
            <Link
              href="/on-bilgilendirme"
              target="_blank"
              className="text-coffee underline"
            >
              Ön bilgilendirme formunu
            </Link>{" "}
            ve{" "}
            <Link
              href="/mesafeli-satis"
              target="_blank"
              className="text-coffee underline"
            >
              mesafeli satış sözleşmesini
            </Link>{" "}
            okudum, onaylıyorum.
          </span>
        </label>
        {state.error ? (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy || !accepted}
          title={accepted ? undefined : "Önce sözleşmeleri onaylayın"}
          className="inline-flex h-12 w-full items-center justify-center rounded-full bg-coffee px-5 text-sm text-background transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy
            ? testMode
              ? "Kaydediliyor"
              : "Ödeme sayfası açılıyor"
            : "Siparişi tamamla"}
        </button>
        <p className="text-xs leading-5 text-muted">
          {testMode
            ? "Site test modunda: sonraki ekran test ödemesidir, kart istenmez ve para çekilmez."
            : "Kart bilgileri iyzico'nun güvenli ödeme sayfasında girilir; bu sitede saklanmaz. Sipariş, ödeme onaylandığında kesinleşir."}{" "}
          Kişisel verileriniz{" "}
          <Link href="/kvkk" target="_blank" className="text-coffee underline">
            KVKK aydınlatma metnine
          </Link>{" "}
          göre işlenir.
        </p>
      </aside>
    </form>
  );
}
