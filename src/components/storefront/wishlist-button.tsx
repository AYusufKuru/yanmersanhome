"use client";

import { useActionState, useEffect, useState } from "react";
import { toggleSaved } from "@/app/(store)/istek-listesi/actions";
import { HeartIcon } from "@/components/storefront/icons";

export function WishlistButton({
  slug,
  saved,
  variant = "icon",
}: {
  slug: string;
  saved: boolean;
  variant?: "icon" | "overlay" | "text" | "cart";
}) {
  const [state, action, pending] = useActionState(toggleSaved, { saved });
  const [override, setOverride] = useState<boolean | null>(null);
  const on = override ?? state.saved;

  useEffect(() => {
    function sync(event: Event) {
      const detail = (event as CustomEvent<{ slug: string; saved: boolean }>)
        .detail;
      if (detail?.slug === slug) {
        setOverride(detail.saved);
      }
    }
    window.addEventListener("yanmersan:wishlist", sync);
    return () => window.removeEventListener("yanmersan:wishlist", sync);
  }, [slug]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("yanmersan:wishlist", {
        detail: { slug, saved: state.saved },
      }),
    );
  }, [slug, state.saved]);
  const label = on ? "İstek listesinde" : "İstek listesine ekle";

  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <button
        type="submit"
        disabled={pending}
        aria-pressed={on}
        aria-label={on ? "İstek listesinden çıkar" : "İstek listesine ekle"}
        className={
          variant === "cart"
            ? `grid h-8 w-8 place-items-center rounded-full bg-white/95 shadow-[0_4px_14px_-6px_rgb(74_52_38/0.55)] transition-colors disabled:opacity-60 ${
                on ? "text-coffee" : "text-espresso/55 hover:text-espresso"
              }`
            : variant === "text"
              ? "inline-flex items-center gap-1.5 text-xs text-[#8a7b70] disabled:opacity-60"
              : variant === "overlay"
                ? `grid h-7 w-7 place-items-center rounded-full bg-white/90 shadow-sm disabled:opacity-60 lg:h-9 lg:w-9 ${
                    on ? "text-coffee" : "text-espresso"
                  }`
                : `grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line bg-card disabled:opacity-60 ${
                    on ? "text-coffee" : "text-espresso"
                  }`
        }
      >
        <HeartIcon
          className={
            variant === "text" || variant === "cart" ? "h-4 w-4" : "h-5 w-5"
          }
          filled={on}
        />
        {variant === "text" ? label : null}
      </button>
      {state.error ? (
        <p role="alert" className="sr-only">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
