"use client";

import { useActionState } from "react";
import { startIyzicoPayment } from "@/app/(store)/siparis/[token]/odeme/actions";

export function IyzicoPayForm({
  token,
  retry,
}: {
  token: string;
  retry?: boolean;
}) {
  const [state, action, pending] = useActionState(startIyzicoPayment, {});

  return (
    <form action={action} className="mt-8 grid gap-3">
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <input type="hidden" name="token" value={token} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center rounded-full bg-coffee px-5 text-sm text-background disabled:opacity-60"
      >
        {pending
          ? "Ödeme sayfası açılıyor"
          : retry
            ? "Kartla yeniden öde"
            : "Kartla öde"}
      </button>
      <p className="text-xs leading-5 text-muted">
        Kart bilgileri iyzico&apos;nun güvenli ödeme sayfasında girilir; bu
        sitede saklanmaz.
      </p>
    </form>
  );
}
