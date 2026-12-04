"use client";

import { useActionState } from "react";
import { toggleSaved } from "@/app/(store)/istek-listesi/actions";
import { HeartIcon } from "@/components/storefront/icons";

export function WishlistButton({
  slug,
  saved,
}: {
  slug: string;
  saved: boolean;
}) {
  const [state, action, pending] = useActionState(toggleSaved, { saved });
  const on = state.saved;

  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        disabled={pending}
        aria-pressed={on}
        aria-label={on ? "İstek listesinden çıkar" : "İstek listesine ekle"}
        className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line bg-card disabled:opacity-60 ${
          on ? "text-coffee" : "text-espresso"
        }`}
      >
        <HeartIcon className="h-5 w-5" filled={on} />
      </button>
      {state.error ? (
        <p role="alert" className="sr-only">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
