"use client";

import { useCallback, useRef, useState } from "react";
import { deleteAddress } from "@/app/(store)/hesap/actions";
import {
  AddressForm,
  type EditableAddress,
} from "@/components/storefront/account-forms";
import { capitalizeFirst, formatPersonName } from "@/lib/format";

const addressCap = 10;

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="10"
        r="2.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M12 5v14M5 12h14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M6 6l12 12M18 6 6 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AddressBook({ addresses }: { addresses: EditableAddress[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<EditableAddress | null>(null);
  // A new key on every open gives the form a fresh state (no old errors).
  const [formKey, setFormKey] = useState(0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const canAdd = addresses.length < addressCap;

  function open(address: EditableAddress | null) {
    setEditing(address);
    setFormKey((key) => key + 1);
    setConfirmId(null);
    dialogRef.current?.showModal();
  }

  const close = useCallback(() => dialogRef.current?.close(), []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl text-espresso">Adresler</h2>
          {addresses.length > 0 ? (
            <p className="mt-1 text-sm text-espresso/60">
              {addresses.length} / {addressCap} kayıtlı adres
            </p>
          ) : null}
        </div>
        {canAdd ? (
          <button
            type="button"
            onClick={() => open(null)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-coffee px-5 text-sm text-background transition hover:bg-espresso"
          >
            <PlusIcon />
            Yeni adres ekle
          </button>
        ) : null}
      </div>

      {addresses.length > 0 ? (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <li
              key={address.id}
              className="flex flex-col rounded-3xl border border-line bg-card p-5 transition hover:border-coffee/40 hover:shadow-[0_18px_40px_-28px_rgba(74,52,38,0.7)]"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cream text-coffee">
                  <PinIcon />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg leading-6 text-espresso">
                    {address.label ? formatPersonName(address.label) : "Adres"}
                  </p>
                  <p className="truncate text-xs uppercase tracking-[0.14em] text-espresso/55">
                    {address.district} / {address.city}
                  </p>
                </div>
              </div>

              <dl className="mt-4 mb-5 space-y-1 text-sm leading-6 text-espresso/80">
                <div>
                  <dt className="sr-only">Alıcı</dt>
                  <dd className="font-medium text-espresso">
                    {formatPersonName(address.fullName)}
                  </dd>
                </div>
                <div>
                  <dt className="sr-only">Telefon</dt>
                  <dd>{address.phone}</dd>
                </div>
                <div>
                  <dt className="sr-only">Açık adres</dt>
                  <dd className="break-words">
                    {capitalizeFirst(address.line)}
                    {address.postalCode ? `, ${address.postalCode}` : ""}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto flex items-center gap-2 border-t border-line/70 pt-4">
                {confirmId === address.id ? (
                  <form
                    action={deleteAddress}
                    className="flex w-full flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="id" value={address.id} />
                    <span className="mr-auto text-sm text-espresso/80">
                      Adres silinsin mi?
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="inline-flex h-9 items-center rounded-full border border-line px-4 text-sm text-espresso"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center rounded-full bg-danger px-4 text-sm text-background"
                    >
                      Sil
                    </button>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => open(address)}
                      className="inline-flex h-9 items-center rounded-full border border-line px-4 text-sm text-espresso transition hover:border-coffee hover:text-coffee"
                    >
                      Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(address.id)}
                      className="inline-flex h-9 items-center rounded-full px-3 text-sm text-danger transition hover:bg-danger/10"
                    >
                      Sil
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-5 flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-10 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-cream text-coffee">
            <PinIcon />
          </span>
          <p className="mt-3 text-base text-espresso">Kayıtlı adres yok.</p>
        </div>
      )}

      {!canAdd ? (
        <p className="mt-4 text-sm text-espresso/70">
          En fazla {addressCap} adres kaydedilir.
        </p>
      ) : null}

      <dialog
        ref={dialogRef}
        aria-labelledby="address-dialog-title"
        onClick={(event) => {
          // A click on the backdrop lands on the dialog element itself.
          if (event.target === event.currentTarget) {
            close();
          }
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-line bg-background p-0 text-espresso shadow-[0_24px_60px_-28px_rgba(74,52,38,0.9)] backdrop:bg-espresso/45"
      >
        <div className="p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2
              id="address-dialog-title"
              className="font-display text-2xl text-espresso"
            >
              {editing ? "Adresi düzenle" : "Yeni adres"}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Kapat"
              className="grid h-9 w-9 place-items-center rounded-full text-espresso/70 transition hover:bg-cream hover:text-espresso"
            >
              <CloseIcon />
            </button>
          </div>
          <AddressForm
            key={formKey}
            address={editing ?? undefined}
            onSaved={close}
          />
        </div>
      </dialog>
    </>
  );
}
