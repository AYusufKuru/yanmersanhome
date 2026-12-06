"use client";

import { useActionState, useEffect } from "react";
import { addToCart } from "@/app/(store)/sepet/actions";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { track } from "@/lib/analytics";

export function AddToCart({
  slug,
  stock,
  price,
  saved,
  formId,
  quantity,
}: {
  slug: string;
  stock: number;
  price: number;
  saved: boolean;
  formId: string;
  quantity: number;
}) {
  const [state, action, pending] = useActionState(addToCart, {});
  const outOfStock = stock < 1;
  const disabled = outOfStock || pending;

  useEffect(() => {
    if (state.added) {
      window.dispatchEvent(new Event("yanmersan:open-cart"));
    }
  }, [state]);

  return (
    <div className="mt-2.5 lg:mt-4">
      <form
        id={formId}
        action={action}
        onSubmit={() => {
          track("AddToCart", {
            content_ids: [slug],
            value: price * quantity,
            currency: "TRY",
          });
        }}
        className="grid gap-2 lg:gap-2.5"
      >
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="quantity" value={quantity} />
        <button
          type="submit"
          name="intent"
          value="cart"
          disabled={disabled}
          className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#5c4336] px-4 text-xs font-semibold tracking-[0.14em] text-white disabled:opacity-60 lg:h-12 lg:tracking-[0.16em]"
        >
          {outOfStock ? "STOKTA YOK" : pending ? "EKLENİYOR" : "SEPETE EKLE"}
        </button>
        <button
          type="submit"
          name="intent"
          value="buy"
          disabled={disabled}
          className="inline-flex h-11 items-center justify-center rounded-full border border-[#5c4336] bg-white text-xs font-semibold tracking-[0.14em] text-[#5c4336] disabled:opacity-60 lg:h-12 lg:tracking-[0.16em]"
        >
          HEMEN AL
        </button>
      </form>
      <div className="mt-3 flex justify-end">
        <WishlistButton slug={slug} saved={saved} variant="text" />
      </div>
      {state.error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
