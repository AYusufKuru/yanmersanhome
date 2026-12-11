"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  deleteOrder,
  updateOrderDetails,
} from "@/app/admin/(panel)/siparisler/actions";
import { primaryButton, secondaryButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { submitKeepingValues } from "@/components/admin/confirm-delete";
import { CityDistrictFields } from "@/components/storefront/city-select";

export type EditableOrder = {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  addressLine: string;
  postalCode: string | null;
  note: string | null;
  giftNote: string | null;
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

const labelClass = "grid gap-1.5 text-sm text-espresso";
const inputClass =
  "h-10 w-full rounded-lg border border-line bg-card px-3 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm";
const areaClass =
  "min-h-20 w-full rounded-lg border border-line bg-card px-3 py-2 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm";

const noField = () => ({});
const noError = () => null;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-xs font-semibold tracking-[0.12em] text-coffee uppercase">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function DetailsForm({
  order,
  onSaved,
}: {
  order: EditableOrder;
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState(updateOrderDetails, {});
  const [company, setCompany] = useState(order.invoiceType === "COMPANY");
  const [separate, setSeparate] = useState(Boolean(order.billingAddressLine));
  const notify = useAdminToast();

  useEffect(() => {
    if (state.saved) {
      notify("Sipariş bilgileri güncellendi.");
      onSaved();
    }
  }, [state.saved, notify, onSaved]);

  return (
    <form
      action={action}
      onSubmit={(event) => submitKeepingValues(event, action)}
      className="grid gap-7"
    >
      <input type="hidden" name="id" value={order.id} />

      <Section title="Müşteri">
        <label className={`${labelClass} sm:col-span-2`}>
          Ad soyad
          <input
            name="fullName"
            required
            defaultValue={order.fullName}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Telefon
          <input
            name="phone"
            type="tel"
            required
            defaultValue={order.phone}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          E-posta
          <input
            name="email"
            type="email"
            required
            defaultValue={order.email}
            className={inputClass}
          />
        </label>
      </Section>

      <Section title="Teslimat adresi">
        <CityDistrictFields
          labelClass={labelClass}
          inputClass={inputClass}
          cityName="city"
          districtName="district"
          cityDefault={order.city}
          districtDefault={order.district}
          field={noField}
          error={noError}
        />
        <label className={`${labelClass} sm:col-span-2`}>
          Açık adres
          <textarea
            name="addressLine"
            required
            defaultValue={order.addressLine}
            className={areaClass}
          />
        </label>
        <label className={labelClass}>
          Posta kodu
          <input
            name="postalCode"
            inputMode="numeric"
            defaultValue={order.postalCode ?? ""}
            className={inputClass}
          />
        </label>
      </Section>

      <Section title="Fatura">
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          {(
            [
              ["INDIVIDUAL", "Bireysel"],
              ["COMPANY", "Kurumsal"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 text-sm text-espresso has-checked:border-coffee has-checked:bg-cream/60"
            >
              <input
                type="radio"
                name="invoiceType"
                value={value}
                defaultChecked={order.invoiceType === value}
                onChange={() => setCompany(value === "COMPANY")}
                className="accent-espresso"
              />
              {label}
            </label>
          ))}
        </div>
        {company ? (
          <>
            <label className={`${labelClass} sm:col-span-2`}>
              Firma ünvanı
              <input
                name="companyName"
                defaultValue={order.companyName ?? ""}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Vergi no
              <input
                name="taxNumber"
                inputMode="numeric"
                defaultValue={order.taxNumber ?? ""}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Vergi dairesi
              <input
                name="taxOffice"
                defaultValue={order.taxOffice ?? ""}
                className={inputClass}
              />
            </label>
          </>
        ) : null}
        <label className="flex items-center gap-2.5 text-sm text-espresso sm:col-span-2">
          <input
            type="checkbox"
            name="billingSeparate"
            checked={separate}
            onChange={(event) => setSeparate(event.target.checked)}
            className="h-4 w-4 accent-espresso"
          />
          Fatura adresi teslimat adresinden farklı
        </label>
        {separate ? (
          <>
            <label className={`${labelClass} sm:col-span-2`}>
              Faturadaki ad soyad
              <input
                name="billingName"
                defaultValue={order.billingName ?? order.fullName}
                className={inputClass}
              />
            </label>
            <CityDistrictFields
              labelClass={labelClass}
              inputClass={inputClass}
              cityName="billingCity"
              districtName="billingDistrict"
              cityDefault={order.billingCity ?? ""}
              districtDefault={order.billingDistrict ?? ""}
              field={noField}
              error={noError}
            />
            <label className={`${labelClass} sm:col-span-2`}>
              Fatura adresi
              <textarea
                name="billingAddressLine"
                defaultValue={order.billingAddressLine ?? ""}
                className={areaClass}
              />
            </label>
            <label className={labelClass}>
              Fatura posta kodu
              <input
                name="billingPostalCode"
                inputMode="numeric"
                defaultValue={order.billingPostalCode ?? ""}
                className={inputClass}
              />
            </label>
          </>
        ) : null}
      </Section>

      <Section title="Notlar">
        <label className={`${labelClass} sm:col-span-2`}>
          Müşteri notu
          <textarea
            name="note"
            defaultValue={order.note ?? ""}
            className={areaClass}
          />
        </label>
        <label className={`${labelClass} sm:col-span-2`}>
          Hediye notu
          <textarea
            name="giftNote"
            maxLength={200}
            defaultValue={order.giftNote ?? ""}
            className={areaClass}
          />
        </label>
      </Section>

      <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-card px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
        {state.error ? (
          <p role="alert" className="mr-auto text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className={`${primaryButton} disabled:opacity-60`}
        >
          {pending ? "Kaydediliyor" : "Kaydet"}
        </button>
      </div>
    </form>
  );
}

/** "Düzenle" button that opens the order's contact, address and invoice form. */
export function OrderDetailsEditor({ order }: { order: EditableOrder }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [formKey, setFormKey] = useState(0);

  function open() {
    setFormKey((key) => key + 1);
    dialog.current?.showModal();
  }
  // Stable, so the form's "saved" effect runs once per save.
  const close = useCallback(() => dialog.current?.close(), []);

  return (
    <>
      <button type="button" onClick={open} className={secondaryButton}>
        Bilgileri düzenle
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="order-edit-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            close();
          }
        }}
        className="m-auto max-h-[92vh] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-line bg-card p-0 text-espresso shadow-[0_24px_60px_-28px_rgba(74,52,38,0.9)] backdrop:bg-espresso/45"
      >
        <div className="p-5 sm:p-6">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2
                id="order-edit-title"
                className="font-display text-2xl text-espresso"
              >
                Sipariş bilgilerini düzenle
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                Ürünler ve tutarlar değiştirilemez; müşterinin onayladığı ve
                ödediği tutardır. Değişiklik geçmişe yazılır.
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Kapat"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-cream hover:text-espresso"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
                <path
                  d="m6 6 12 12M18 6 6 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          {formKey > 0 ? (
            <DetailsForm key={formKey} order={order} onSaved={close} />
          ) : null}
        </div>
      </dialog>
    </>
  );
}

/** Delete for orders that never became a sale; otherwise says why not. */
export function DeleteOrder({
  id,
  number,
  blocker,
}: {
  id: string;
  number: string;
  blocker: string | null;
}) {
  const [state, action, pending] = useActionState(deleteOrder, {});
  const [asking, setAsking] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  if (blocker) {
    return <p className="text-sm leading-6 text-muted">{blocker}</p>;
  }

  return (
    <form ref={form} action={action} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm leading-6 text-muted">
        Bu siparişin parası alınmadı. Silinirse tüm kaydı kalıcı olarak gider.
      </p>
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => setAsking(true)}
        className="inline-flex h-10 items-center justify-center rounded-lg border border-danger px-4 text-sm text-danger transition hover:bg-danger/5 disabled:opacity-60"
      >
        {pending ? "Siliniyor" : "Siparişi sil"}
      </button>
      {asking ? (
        <ConfirmDialog
          title="Sipariş silinsin mi?"
          text={`${number} numaralı sipariş ve geçmişi kalıcı olarak silinir. Bu işlem geri alınamaz.`}
          confirmLabel="Sil"
          tone="danger"
          pending={pending}
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false);
            form.current?.requestSubmit();
          }}
        />
      ) : null}
    </form>
  );
}
