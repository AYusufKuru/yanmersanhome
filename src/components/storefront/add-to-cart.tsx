"use client";

import { useActionState, useEffect, useState } from "react";
import { addToCart } from "@/app/(store)/sepet/actions";
import { WishlistButton } from "@/components/storefront/wishlist-button";
import { track } from "@/lib/analytics";

export function AddToCart({
  slug,
  stock,
  price,
  saved,
  formId,
}: {
  slug: string;
  stock: number;
  price: number;
  saved: boolean;
  formId: string;
}) {
  const [state, action, pending] = useActionState(addToCart, {});
  const [quantity, setQuantity] = useState(1);
  const outOfStock = stock < 1;
  const disabled = outOfStock || pending;
  const max = Math.max(stock, 1);

  useEffect(() => {
    if (state.added) {
      window.dispatchEvent(new Event("yanmersan:open-cart"));
    }
  }, [state]);

  return (
    <div className="mt-4">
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
        className="grid gap-2.5"
      >
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="quantity" value={quantity} />
        <div className="flex items-center gap-2">
          <div className="inline-flex h-12 shrink-0 items-center rounded-full border border-[#eadfd3] bg-white">
            <button
              type="button"
              aria-label="Adedi azalt"
              disabled={outOfStock || quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              className="grid h-12 w-10 place-items-center rounded-full text-lg text-espresso disabled:opacity-40"
            >
              −
            </button>
            <span className="min-w-5 text-center text-sm text-espresso">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Adedi artır"
              disabled={outOfStock || quantity >= max}
              onClick={() =>
                setQuantity((value) => Math.min(max, value + 1))
              }
              className="grid h-12 w-10 place-items-center rounded-full text-lg text-espresso disabled:opacity-40"
            >
              +
            </button>
          </div>
          <button
            type="submit"
            name="intent"
            value="cart"
            disabled={disabled}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-[#5c4336] px-4 text-xs font-semibold tracking-[0.16em] text-white disabled:opacity-60"
          >
            {outOfStock ? "STOKTA YOK" : pending ? "EKLENİYOR" : "SEPETE EKLE"}
          </button>
        </div>
        <button
          type="submit"
          name="intent"
          value="buy"
          disabled={disabled}
          className="inline-flex h-12 items-center justify-center rounded-full border border-[#5c4336] bg-white text-xs font-semibold tracking-[0.16em] text-[#5c4336] disabled:opacity-60"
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
