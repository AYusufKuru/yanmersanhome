"use client";

import { useActionState, useEffect } from "react";
import { saveShippingSettings } from "@/app/admin/(panel)/ayarlar/actions";
import { primaryButton } from "@/components/admin/admin-ui";
import { useAdminToast } from "@/components/admin/admin-toast";
import { submitKeepingValues } from "@/components/admin/confirm-delete";

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-card pr-3 pl-8 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm";

function MoneyField({
  name,
  label,
  hint,
  defaultValue,
  required,
}: {
  name: string;
  label: string;
  hint: string;
  defaultValue: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-2 text-sm text-espresso">
      <span className="font-medium">{label}</span>
      <span className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
          ₺
        </span>
        <input
          name={name}
          inputMode="decimal"
          autoComplete="off"
          required={required}
          defaultValue={defaultValue}
          className={inputClass}
        />
      </span>
      <span className="text-xs leading-5 text-muted">{hint}</span>
    </label>
  );
}

function plain(value: number | null) {
  return value === null ? "" : String(value).replace(".", ",");
}

export function ShippingForm({
  shippingFee,
  freeShippingLimit,
  minOrderAmount,
}: {
  shippingFee: number;
  freeShippingLimit: number | null;
  minOrderAmount: number | null;
}) {
  const [state, action, pending] = useActionState(saveShippingSettings, {});
  const notify = useAdminToast();

  useEffect(() => {
    if (state.saved) {
      notify("Kargo ayarları kaydedildi.");
    }
  }, [state.saved, notify]);

  return (
    <form
      action={action}
      onSubmit={(event) => submitKeepingValues(event, action)}
      className="grid gap-5"
    >
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <MoneyField
          name="shippingFee"
          label="Kargo ücreti"
          hint="Her siparişe eklenir. Her zaman ücretsiz kargo için 0 yazın."
          defaultValue={plain(shippingFee)}
          required
        />
        <MoneyField
          name="freeShippingLimit"
          label="Ücretsiz kargo sınırı"
          hint="İndirim sonrası sepet bu tutara ulaşınca kargo ücretsiz olur. Boş bırakırsanız ücretsiz kargo uygulanmaz."
          defaultValue={plain(freeShippingLimit)}
        />
        <MoneyField
          name="minOrderAmount"
          label="Minimum sipariş tutarı"
          hint="Bunun altındaki sepetlerle sipariş verilemez. Boş bırakırsanız sınır yoktur."
          defaultValue={plain(minOrderAmount)}
        />
      </div>
      <div>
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
