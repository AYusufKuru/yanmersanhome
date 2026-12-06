"use client";

import { useState } from "react";
import { AddToCart } from "@/components/storefront/add-to-cart";
import { formatLira } from "@/lib/format";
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
  saved,
  price,
  compare,
  offerLabel,
  defaultWidth,
  defaultHeight,
  areaIncrease,
  areaDecrease,
}: {
  formId: string;
  slug: string;
  stock: number;
  saved: boolean;
  price: number;
  compare: number | null;
  offerLabel: string | null;
  defaultWidth: number;
  defaultHeight: number;
  areaIncrease: number;
  areaDecrease: number;
}) {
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
  const customWidth = inRange && entered ? entered.width : defaultWidth;
  const customHeight = inRange && entered ? entered.height : defaultHeight;
  const shown = customReady
    ? sizedLira(price, customWidth, customHeight, rates)
    : price;
  const shownCompare =
    compare === null
      ? null
      : customReady
        ? sizedLira(compare, customWidth, customHeight, rates)
        : compare;
  const strike =
    shownCompare !== null && shownCompare > shown ? shownCompare : null;
  const discount =
    strike !== null ? Math.round((1 - shown / strike) * 100) : 0;
  const customActive = width !== "" || height !== "";
  const customSize = customSizeLabel(width, height);
  const outOfStock = stock < 1;
  const max = Math.max(stock, 1);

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
          <span className="min-w-4 text-center text-sm text-espresso">{quantity}</span>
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
              {formatLira(shown)}
            </span>
          ) : (
            <span className="text-2xl leading-none font-bold text-[#3f2e27]/40 lg:text-[2rem]">
              Stokta yok
            </span>
          )}
          {strike && stock > 0 ? (
            <span className="pb-0.5 text-sm text-[#b3a69c] line-through lg:text-base">
              {formatLira(strike)}
            </span>
          ) : null}
          {discount > 0 && stock > 0 ? (
            <span className="mb-0.5 rounded-full bg-[#3a2a22] px-2 py-1 text-xs font-semibold tracking-wide text-white lg:py-1 lg:text-[11px]">
              %{discount} İNDİRİM
            </span>
          ) : null}
        </p>
      </div>
      {offerLabel ? (
        <p className="mt-3 inline-flex rounded-full bg-cream px-3 py-1.5 text-sm text-espresso">
          {offerLabel}
        </p>
      ) : null}
      {customReady ? (
        <div className="mt-2.5 rounded-xl border border-[#eadfd3] bg-white px-2.5 py-2 lg:mt-4 lg:rounded-2xl lg:px-4 lg:py-3">
          <p className="text-xs font-semibold text-[#3f2e27] lg:text-sm">
            Özel Ölçü Seçeneği
          </p>
          <p className="mt-0.5 text-[10px] text-[#8a7b70] lg:text-xs">
            Ürün ölçüsü {defaultWidth} x {defaultHeight} cm. İstediğiniz ölçüde
            üretim yapılır.
          </p>
          <div className="mt-3">
            <p className="text-[10px] font-medium text-[#8a7b70] lg:text-xs">
              Kendi ölçünüz
            </p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <label className="min-w-0">
                <span className="sr-only">En, santimetre</span>
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="En"
                  value={width}
                  onChange={(event) => setDimension("width", event.target.value)}
                  className={`h-8 w-16 rounded-full px-3 text-center text-xs outline-none ${
                    customActive
                      ? "bg-[#5c4336] text-white placeholder:text-white/70"
                      : "border border-[#eadfd3] bg-white text-[#3f2e27] placeholder:text-[#b3a69c]"
                  }`}
                />
              </label>
              <span className="text-xs text-[#8a7b70]" aria-hidden>
                x
              </span>
              <label className="min-w-0">
                <span className="sr-only">Boy, santimetre</span>
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Boy"
                  value={height}
                  onChange={(event) => setDimension("height", event.target.value)}
                  className={`h-8 w-16 rounded-full px-3 text-center text-xs outline-none ${
                    customActive
                      ? "bg-[#5c4336] text-white placeholder:text-white/70"
                      : "border border-[#eadfd3] bg-white text-[#3f2e27] placeholder:text-[#b3a69c]"
                  }`}
                />
              </label>
              <span className="text-[10px] text-[#8a7b70] lg:text-xs">cm</span>
            </div>
            {entered && !inRange ? (
              <p className="mt-1.5 text-[10px] text-[#8a4b3a] lg:text-xs">
                Ölçü 1 ile 400 cm arasında olmalı.
              </p>
            ) : null}
          </div>
          <input type="hidden" name="customSize" value={customSize} form={formId} />
        </div>
      ) : null}
      <AddToCart
        slug={slug}
        stock={stock}
        price={shown}
        saved={saved}
        formId={formId}
        quantity={quantity}
      />
    </>
  );
}
