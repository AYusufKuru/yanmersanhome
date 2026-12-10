"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import {
  invalidClass,
  useFieldErrors,
} from "@/components/storefront/use-field-errors";
import {
  requestRestockAlert,
  type StockAlertState,
} from "@/app/(store)/urun/actions";

/** "Gelince haber ver": one e-mail when the product is back in stock. */
export function StockAlertForm({
  slug,
  email,
  compact = false,
}: {
  slug: string;
  email?: string | null;
  compact?: boolean;
}) {
  const [state, action, pending] = useActionState<StockAlertState, FormData>(
    requestRestockAlert,
    {},
  );
  const id = useId();
  const { formProps, field, error } = useFieldErrors(state.fieldErrors);

  if (state.saved) {
    return (
      <p
        role="status"
        className={`rounded-2xl bg-[#f3e6d6] px-4 py-3 text-sm text-[#5c4336] ${compact ? "mt-3" : "mt-4"}`}
      >
        E-postanıza bir onay bağlantısı gönderdik. Onayladığınızda, ürün yeniden
        stoğa girince size bir kez haber vereceğiz.
      </p>
    );
  }

  return (
    <form
      action={action}
      {...formProps}
      className={`rounded-2xl border border-[#eadfd3] bg-white ${compact ? "mt-3 p-3" : "mt-4 p-4"}`}
    >
      <input type="hidden" name="slug" value={slug} />
      {compact ? null : (
        <p className="text-sm font-semibold text-[#3f2e27]">
          Gelince haber ver
        </p>
      )}
      {error("email")}
      <div className={`flex gap-2 ${compact ? "" : "mt-2"}`}>
        <label htmlFor={`${id}-email`} className="sr-only">
          E-posta
        </label>
        <input
          {...field("email")}
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="E-posta adresiniz"
          defaultValue={state.email ?? email ?? ""}
          className={`h-11 min-w-0 flex-1 rounded-full border border-[#eadfd3] bg-white px-4 text-sm text-[#3f2e27] outline-none placeholder:text-[#b3a69c] focus:border-[#5c4336] ${invalidClass}`}
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 shrink-0 items-center rounded-full bg-[#5c4336] px-4 text-xs font-semibold tracking-[0.1em] text-white uppercase disabled:opacity-60"
        >
          {pending ? "Kaydediliyor" : "Haber ver"}
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <p className="mt-2 text-[11px] leading-5 text-[#8a7b70]">
        E-postanız yalnızca bu ürün stoğa girdiğinde size bir kez haber vermek
        için kullanılır ve gönderimden sonra silinir.{" "}
        <Link href="/kvkk" className="underline">
          KVKK aydınlatma metni
        </Link>
      </p>
    </form>
  );
}
