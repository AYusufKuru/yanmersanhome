"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  answerStockAlert,
  type StockAlertConfirmState,
} from "@/app/(store)/urun/actions";

const doneText = {
  confirmed:
    "Onaylandı. Ürün stoğa girdiğinde size bir kez e-posta göndereceğiz.",
  cancelled: "İsteğiniz silindi. Size e-posta göndermeyeceğiz.",
  missing: "Bu bağlantı geçersiz ya da daha önce kullanılmış.",
} as const;

export function StockAlertConfirm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<
    StockAlertConfirmState,
    FormData
  >(answerStockAlert, {});

  if (state.done) {
    return (
      <div className="mt-6">
        <p role="status" className="text-base text-espresso">
          {doneText[state.done]}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-coffee px-6 text-sm text-background"
        >
          Alışverişe devam et
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 flex flex-wrap justify-center gap-3">
      <input type="hidden" name="token" value={token} />
      <button
        type="submit"
        name="choice"
        value="confirm"
        disabled={pending}
        className="inline-flex h-11 items-center rounded-full bg-coffee px-6 text-sm text-background disabled:opacity-60"
      >
        Evet, haber verin
      </button>
      <button
        type="submit"
        name="choice"
        value="cancel"
        disabled={pending}
        className="inline-flex h-11 items-center rounded-full border border-line px-6 text-sm text-espresso disabled:opacity-60"
      >
        Hayır, isteği sil
      </button>
    </form>
  );
}
