"use client";

import { useActionState } from "react";
import { submitKeepingValues } from "@/components/admin/confirm-delete";
import { createOffer } from "@/app/admin/(panel)/teklifler/actions";

const inputClass =
  "mt-2 h-10 w-full rounded-lg border border-line bg-card px-3 text-base sm:text-sm text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15";

export function OfferForm({
  products,
}: {
  products: { id: string; name: string; status: string }[];
}) {
  const [state, action, pending] = useActionState(createOffer, {});

  return (
    <form
      action={action}
      onSubmit={(event) => submitKeepingValues(event, action)}
      className="grid gap-4"
    >
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <label className="text-sm text-espresso">
        Kaç üründe
        <input
          name="minQuantity"
          type="number"
          min={2}
          max={20}
          defaultValue={2}
          required
          className={inputClass}
        />
      </label>
      <label className="text-sm text-espresso">
        İndirim yüzdesi
        <input
          name="percent"
          type="number"
          min={1}
          max={90}
          defaultValue={50}
          required
          className={inputClass}
        />
      </label>
      <fieldset>
        <legend className="text-sm text-espresso">Ürünler</legend>
        {products.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Önce bir ürün ekleyin.</p>
        ) : (
          <div className="mt-2 max-h-64 space-y-2 overflow-y-auto rounded-xl border border-line bg-card p-3">
            {products.map((product) => (
              <label
                key={product.id}
                className="flex items-start gap-3 text-sm text-espresso"
              >
                <input
                  type="checkbox"
                  name="productId"
                  value={product.id}
                  className="mt-1"
                />
                <span>
                  {product.name}
                  {product.status === "ACTIVE" ? "" : " · taslak"}
                </span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <label className="flex h-12 items-center gap-3 text-sm text-espresso">
        <input name="active" type="checkbox" defaultChecked />
        Aktif
      </label>
      <button
        type="submit"
        disabled={pending || products.length === 0}
        className="inline-flex h-10 items-center justify-center rounded-lg bg-espresso font-medium hover:bg-coffee px-5 text-sm text-background disabled:opacity-60"
      >
        {pending ? "Kaydediliyor" : "Teklifi kaydet"}
      </button>
    </form>
  );
}
