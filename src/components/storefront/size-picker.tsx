"use client";

import { useState } from "react";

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
  sizes,
  formId,
}: {
  sizes: { id: string; label: string }[];
  formId: string;
}) {
  const [selected, setSelected] = useState(sizes[0]?.id ?? "");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const customActive = width !== "" || height !== "";
  const customSize = customSizeLabel(width, height);

  function pickPreset(id: string) {
    setSelected(id);
    setWidth("");
    setHeight("");
  }

  function setDimension(side: "width" | "height", raw: string) {
    const next = raw.replace(/\D/g, "").slice(0, 3);
    const nextWidth = side === "width" ? next : width;
    const nextHeight = side === "height" ? next : height;
    setWidth(nextWidth);
    setHeight(nextHeight);
    setSelected(nextWidth || nextHeight ? "" : (sizes[0]?.id ?? ""));
  }

  return (
    <div className="mt-2.5 rounded-xl border border-[#eadfd3] bg-white px-2.5 py-2 lg:mt-4 lg:rounded-2xl lg:px-4 lg:py-3">
      <p className="text-xs font-semibold text-[#3f2e27] lg:text-sm">Özel Ölçü Seçeneği</p>
      <p className="mt-0.5 text-[10px] text-[#8a7b70] lg:text-xs">
        İstediğiniz ölçüde üretim yapılır.
      </p>
      {sizes.length > 0 ? (
        <fieldset className="mt-3">
          <legend className="sr-only">Ölçü</legend>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const on = !customActive && selected === size.id;
              return (
                <button
                  key={size.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pickPreset(size.id)}
                  className={`inline-flex h-8 items-center rounded-full px-3 text-xs ${
                    on
                      ? "bg-[#5c4336] text-white"
                      : "border border-[#eadfd3] bg-white text-[#3f2e27]"
                  }`}
                >
                  {size.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}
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
      </div>
      <input type="hidden" name="sizeId" value={customActive ? "" : selected} form={formId} />
      <input type="hidden" name="customSize" value={customSize} form={formId} />
    </div>
  );
}
