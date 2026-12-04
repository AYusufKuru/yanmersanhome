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
        className="grid gap-1.5 lg:gap-2.5"
      >
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="quantity" value={quantity} />
        <div className="flex items-center gap-2">
          <div className="inline-flex h-9 shrink-0 items-center rounded-full border border-[#eadfd3] bg-white lg:h-12">
            <button
              type="button"
              aria-label="Adedi azalt"
              disabled={outOfStock || quantity <= 1}
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              className="grid h-9 w-7 place-items-center rounded-full text-base text-espresso disabled:opacity-40 lg:h-12 lg:w-10 lg:text-lg"
            >
              −
            </button>
            <span className="min-w-4 text-center text-xs text-espresso lg:min-w-5 lg:text-sm">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Adedi artır"
              disabled={outOfStock || quantity >= max}
              onClick={() =>
                setQuantity((value) => Math.min(max, value + 1))
              }
              className="grid h-9 w-7 place-items-center rounded-full text-base text-espresso disabled:opacity-40 lg:h-12 lg:w-10 lg:text-lg"
            >
              +
            </button>
          </div>
          <button
            type="submit"
            name="intent"
            value="cart"
            disabled={disabled}
            className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-[#5c4336] px-2 text-[10px] font-semibold tracking-[0.12em] text-white disabled:opacity-60 lg:h-12 lg:px-4 lg:text-xs lg:tracking-[0.16em]"
          >
            {outOfStock ? "STOKTA YOK" : pending ? "EKLENİYOR" : "SEPETE EKLE"}
          </button>
        </div>
        <button
          type="submit"
          name="intent"
          value="buy"
          disabled={disabled}
          className="inline-flex h-9 items-center justify-center rounded-full border border-[#5c4336] bg-white text-[10px] font-semibold tracking-[0.12em] text-[#5c4336] disabled:opacity-60 lg:h-12 lg:text-xs lg:tracking-[0.16em]"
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
