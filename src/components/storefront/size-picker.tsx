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
    <div className="mt-4 rounded-2xl border border-line bg-white px-4 py-3">
      <p className="text-sm font-medium text-espresso">Özel Ölçü Seçeneği</p>
      <p className="mt-0.5 text-xs text-muted">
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
                  className={`inline-flex h-9 items-center rounded-full px-3 text-sm ${
                    on
                      ? "bg-espresso text-background"
                      : "border border-line bg-white text-espresso"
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
