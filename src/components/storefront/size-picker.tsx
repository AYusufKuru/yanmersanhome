"use client";

import { useState } from "react";

export function SizePicker({
  sizes,
  formId,
}: {
  sizes: { id: string; label: string }[];
  formId: string;
}) {
  const [selected, setSelected] = useState(sizes[0]?.id ?? "");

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
              const on = selected === size.id;
              return (
                <button
                  key={size.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelected(size.id)}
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
          <input type="hidden" name="sizeId" value={selected} form={formId} />
        </fieldset>
      ) : null}
    </div>
  );
}
