"use client";

import { useEffect, useState } from "react";
import { AddToCart } from "@/components/storefront/add-to-cart";
import { formatPrice } from "@/lib/format";
import { sizedLira, type AreaRates } from "@/lib/size-price";

function customSizeLabel(width: string, height: string) {
  if (!width && !height) {
    return "";
  }
  if (/^\d+$/.test(width) && /^\d+$/.test(height)) {
    return `${Number(width)} x ${Number(height)}`;
  }
  return `${width} x ${height}`;
}

export function SizePicker({
  formId,
  slug,
  stock,
  price,
  compare,
  offerLabels,
  defaultWidth,
  defaultHeight,
  areaIncrease,
  areaDecrease,
  shippingNote = null,
}: {
  formId: string;
  slug: string;
  stock: number;
  price: number;
  compare: number | null;
  /** Campaigns this product is part of. */
  offerLabels: string[];
  defaultWidth: number;
  defaultHeight: number;
  areaIncrease: number;
  areaDecrease: number;
  shippingNote?: string | null;
}) {
  const [mode, setMode] = useState<"standard" | "custom">("standard");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [quantity, setQuantity] = useState(1);
  const rates: AreaRates = {
    defaultWidth,
    defaultHeight,
    areaIncrease,
    areaDecrease,
  };
  const customReady = defaultWidth >= 1 && defaultHeight >= 1;
  const entered =
    /^\d+$/.test(width) && /^\d+$/.test(height)
      ? { width: Number(width), height: Number(height) }
      : null;
  const inRange =
    entered !== null &&
    entered.width >= 1 &&
    entered.width <= 400 &&
    entered.height >= 1 &&
    entered.height <= 400;
  const useCustom = mode === "custom" && inRange && entered !== null;
  const customWidth = useCustom && entered ? entered.width : defaultWidth;
  const customHeight = useCustom && entered ? entered.height : defaultHeight;
  const shown = customReady
    ? sizedLira(price, customWidth, customHeight, rates)
    : price;
  // The old price is a recorded 30-day lowest price of the standard size.
  // A custom size never had a price before, so it shows no discount.
  const strike =
    mode === "standard" && compare !== null && compare > shown ? compare : null;
  const discount = strike !== null ? Math.round((1 - shown / strike) * 100) : 0;
  // Standard sends nothing (server uses the default size). Custom always sends
  // "En x Boy", so empty or partial fields are refused instead of silently
  // becoming the standard size.
  const customSize =
    mode === "custom" ? customSizeLabel(width, height) || "x" : "";
  const outOfStock = stock < 1;
  const max = Math.max(stock, 1);
  const customInvalid = mode === "custom" && !useCustom;
  const [barShown, setBarShown] = useState(false);

  // Phones: keep price and "Sepete ekle" on screen once the main buttons are
  // out of view. Desktop already shows them beside the photo.
  useEffect(() => {
    const form = document.getElementById(formId);
    if (!form || outOfStock) {
      return;
    }
    const phone = window.matchMedia("(max-width: 1023px)");
    // Only once the buttons have scrolled away upwards, not while they are
    // still below the first screen. A scroll check (not an observer), so a
    // jump from below straight to above is caught too.
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const passed = form.getBoundingClientRect().bottom < 0;
        setBarShown(phone.matches && passed);
      });
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    phone.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", sync);
      phone.removeEventListener("change", sync);
    };
  }, [formId, outOfStock]);

  useEffect(() => {
    if (!barShown) {
      return;
    }
    // Room under the footer so the bar never hides the last lines.
    document.body.style.paddingBottom = "5rem";
    return () => {
      document.body.style.paddingBottom = "";
    };
  }, [barShown]);

  function buyFromBar() {
    const form = document.getElementById(formId);
    if (!(form instanceof HTMLFormElement)) {
      return;
    }
    if (customInvalid) {
      // Send the customer to the size fields instead of a hidden error.
      form.scrollIntoView({ behavior: "smooth", block: "center" });
      document
        .querySelector<HTMLInputElement>(`[data-size-field="${formId}"]`)
        ?.focus({ preventScroll: true });
      return;
    }
    const cartButton = form.querySelector<HTMLButtonElement>(
      'button[name="intent"][value="cart"]',
    );
    form.requestSubmit(cartButton ?? undefined);
  }

  const pill =
    "inline-flex h-9 cursor-pointer items-center rounded-full border border-[#eadfd3] bg-white px-3.5 text-xs text-[#3f2e27] transition-colors has-[:checked]:border-[#5c4336] has-[:checked]:bg-[#5c4336] has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#5c4336]/40 has-[:focus-visible]:ring-offset-1 lg:text-sm";

  function setDimension(side: "width" | "height", raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, 3);
    if (side === "width") {
      setWidth(next);
    } else {
      setHeight(next);
    }
  }

  return (
    <>
      <div className="mt-3 flex items-center justify-start gap-3">
        <div className="inline-flex h-11 shrink-0 items-center rounded-full border border-[#eadfd3] bg-white">
          <button
            type="button"
            aria-label="Adedi azalt"
            disabled={outOfStock || quantity <= 1}
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            className="grid h-11 w-9 place-items-center rounded-full text-base text-espresso disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-4 text-center text-sm text-espresso">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Adedi artır"
            disabled={outOfStock || quantity >= max}
            onClick={() => setQuantity((value) => Math.min(max, value + 1))}
            className="grid h-11 w-9 place-items-center rounded-full text-base text-espresso disabled:opacity-40"
          >
            +
          </button>
        </div>
        <p className="flex min-w-0 flex-wrap items-end gap-2.5">
          {stock > 0 ? (
            <span className="text-2xl leading-none font-bold tracking-tight text-[#3f2e27] lg:text-[2rem]">
              {formatPrice(shown)}
            </span>
          ) : (
            <span className="text-2xl leading-none font-bold text-[#3f2e27]/40 lg:text-[2rem]">
              Stokta yok
            </span>
          )}
          {strike && stock > 0 ? (
            <span className="pb-0.5 text-sm text-[#6f6259] line-through lg:text-base">
              <span className="sr-only">Son 30 günün en düşük fiyatı: </span>
              {formatPrice(strike)}
            </span>
          ) : null}
          {stock > 0 ? (
            <span className="pb-0.5 text-xs text-[#6f6259]">KDV dahil</span>
          ) : null}
          {discount > 0 && stock > 0 ? (
            <span className="mb-0.5 rounded-full bg-[#3a2a22] px-2 py-1 text-xs font-semibold tracking-wide text-white lg:py-1 lg:text-[11px]">
              %{discount} İNDİRİM
            </span>
          ) : null}
        </p>
      </div>
      {shippingNote ? (
        <p className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#b9d8b4] bg-[#eaf5e7] px-3.5 py-2.5 text-sm font-semibold text-[#24582b] lg:text-[15px]">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 shrink-0 text-[#2f7a37]"
            aria-hidden
          >
            <path
              d="M3 7.5h11V16H3zM14 10.5h4.2L20.5 14V16H14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="7" cy="17.6" r="1.35" fill="currentColor" />
            <circle cx="16.5" cy="17.6" r="1.35" fill="currentColor" />
          </svg>
          {shippingNote}
        </p>
      ) : null}
      {stock > 0 ? (
        <p className="mt-2 text-xs text-[#6f6259] lg:text-sm">
          Kargoya verildikten sonra genellikle 1–3 iş gününde teslim edilir.
        </p>
      ) : null}
      {offerLabels.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Kampanyalar">
          {offerLabels.map((label) => (
            <li
              key={label}
              className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-sm text-espresso"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 text-coffee"
              >
                <path
                  d="M4 12.5V5a1 1 0 0 1 1-1h7.5l7.5 7.5-8.5 8.5L4 12.5Zm4.5-4a1.2 1.2 0 1 0 0 .1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
              </svg>
              {label}
            </li>
          ))}
        </ul>
      ) : null}
      {customReady ? (
        <fieldset className="mt-2.5 rounded-xl border border-[#eadfd3] bg-white px-2.5 py-2 lg:mt-4 lg:rounded-2xl lg:px-4 lg:py-3">
          <legend className="sr-only">Ölçü seçimi</legend>
          <p
            className="text-xs font-semibold text-[#3f2e27] lg:text-sm"
            aria-hidden
          >
            Ölçü
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className={pill}>
              <input
                type="radio"
                name={`${formId}-size-mode`}
                value="standard"
                checked={mode === "standard"}
                onChange={() => setMode("standard")}
                className="sr-only"
              />
              {defaultWidth} × {defaultHeight} cm
            </label>
            {mode === "custom" ? (
              // The chosen "Kendi ölçünüz" pill becomes the size entry itself.
              <div className="inline-flex h-9 items-center gap-1 rounded-full bg-[#5c4336] pr-3 pl-1.5 text-xs text-white lg:text-sm">
                <input
                  type="radio"
                  name={`${formId}-size-mode`}
                  value="custom"
                  checked
                  readOnly
                  className="sr-only"
                  aria-label="Kendi ölçünüz"
                />
                <label className="min-w-0">
                  <span className="sr-only">En, santimetre</span>
                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="En"
                    data-size-field={formId}
                    autoFocus
                    value={width}
                    onChange={(event) =>
                      setDimension("width", event.target.value)
                    }
                    className="h-6.5 w-12 rounded-full bg-white/15 text-center text-xs text-white outline-none placeholder:text-white/60 focus:bg-white/25"
                  />
                </label>
                <span aria-hidden>×</span>
                <label className="min-w-0">
                  <span className="sr-only">Boy, santimetre</span>
                  <input
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Boy"
                    value={height}
                    onChange={(event) =>
                      setDimension("height", event.target.value)
                    }
                    className="h-6.5 w-12 rounded-full bg-white/15 text-center text-xs text-white outline-none placeholder:text-white/60 focus:bg-white/25"
                  />
                </label>
                <span className="text-[11px] text-white/80">cm</span>
              </div>
            ) : (
              <label className={pill}>
                <input
                  type="radio"
                  name={`${formId}-size-mode`}
                  value="custom"
                  checked={false}
                  onChange={() => setMode("custom")}
                  className="sr-only"
                />
                Kendi ölçünüz
              </label>
            )}
          </div>
          {mode === "custom" ? (
            <p
              role="note"
              className="mt-2 rounded-lg bg-[#fdf1e4] px-2.5 py-2 text-[11px] leading-snug text-[#7a3f1d] lg:text-xs"
            >
              Kendi ölçünüzle size özel kesilir: bu üründe 14 günlük cayma hakkı
              yoktur. Ayıplı ürün haklarınız saklıdır.
            </p>
          ) : null}
          {mode === "custom" && entered && !inRange ? (
            <p className="mt-1.5 text-[10px] text-[#8a4b3a] lg:text-xs">
              Ölçü 1 ile 400 cm arasında olmalı.
            </p>
          ) : null}
          <input
            type="hidden"
            name="customSize"
            value={customSize}
            form={formId}
          />
        </fieldset>
      ) : null}
      <AddToCart
        slug={slug}
        stock={stock}
        price={shown}
        formId={formId}
        quantity={quantity}
      />
      {barShown ? (
        <div
          data-sticky-buy
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#eadfd3] bg-[#fbf6ef]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-18px_rgb(28_16_10/0.45)] backdrop-blur lg:hidden"
        >
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-lg leading-none font-bold tracking-tight text-[#3f2e27]">
                {formatPrice(shown * quantity)}
              </p>
              <p className="mt-1 truncate text-[11px] text-[#6f6259]">
                KDV dahil
                {quantity > 1 ? ` · ${quantity} adet` : ""}
                {mode === "custom" && useCustom
                  ? ` · ${width} × ${height} cm`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={buyFromBar}
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#5c4336] px-6 text-xs font-semibold tracking-[0.14em] text-white"
            >
              {customInvalid ? "ÖLÇÜ GİRİN" : "SEPETE EKLE"}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
