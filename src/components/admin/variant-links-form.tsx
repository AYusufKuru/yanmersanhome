"use client";

import { useActionState, useState } from "react";
import type { VariantState } from "@/app/admin/(panel)/urunler/actions";
import { Panel, primaryButton } from "@/components/admin/admin-ui";

export type VariantOption = {
  id: string;
  name: string;
  sku: string;
  image: string | null;
  label: string | null;
  active: boolean;
  linked: boolean;
};

export function VariantLinksForm({
  action,
  label,
  options,
}: {
  action: (state: VariantState, formData: FormData) => Promise<VariantState>;
  label: string;
  options: VariantOption[];
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase("tr-TR");
  const linkedCount = options.filter((option) => option.linked).length;

  return (
    <Panel title="Varyantlar" className="mt-6">
      <p className="mb-4 text-sm text-muted">
        Aynı ürünün farklı renk veya modellerini birbirine bağlayın. Bağlı
        ürünler kendi sayfalarında varyant olarak görünür; müşteri tıklayınca o
        ürünün sayfasına geçer. Bir ürünü bağlamak yeterli, bağlantı iki yönlü
        olur.
      </p>
      <form action={formAction} className="space-y-4">
        <label className="block max-w-sm">
          <span className="text-sm font-medium text-espresso">
            Bu ürünün varyant adı
          </span>
          <input
            name="variantLabel"
            defaultValue={label}
            maxLength={40}
            placeholder="Örn. Gold, Gümüş, 30×20 cm"
            className="mt-1 h-10 w-full rounded-lg border border-line bg-background px-3 text-sm"
          />
          <span className="mt-1 block text-xs text-muted">
            Boş bırakılırsa ürün adı gösterilir.
          </span>
        </label>

        <fieldset>
          <legend className="text-sm font-medium text-espresso">
            Bağlı ürünler ({linkedCount})
          </legend>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ürün adı veya stok kodu ara"
            aria-label="Bağlanacak ürünü ara"
            className="mt-2 h-10 w-full max-w-sm rounded-lg border border-line bg-background px-3 text-sm"
          />
          <ul className="mt-2 max-h-80 divide-y divide-line overflow-y-auto rounded-lg border border-line">
            {options.map((option) => {
              const visible =
                !needle ||
                option.name.toLocaleLowerCase("tr-TR").includes(needle) ||
                option.sku.toLocaleLowerCase("tr-TR").includes(needle);
              return (
                <li key={option.id} className={visible ? "" : "hidden"}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-background">
                    <input
                      type="checkbox"
                      name="linked"
                      value={option.id}
                      defaultChecked={option.linked}
                      className="h-4 w-4 shrink-0"
                    />
                    {option.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={option.image}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <span className="h-10 w-10 shrink-0 rounded-md bg-background" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-espresso">
                        {option.name}
                      </span>
                      <span className="block text-xs text-muted">
                        {option.sku}
                        {option.label ? ` · Varyant adı: ${option.label}` : ""}
                        {option.active ? "" : " · Yayında değil"}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? "Kaydediliyor…" : "Varyantları kaydet"}
          </button>
          {state.error ? (
            <p role="alert" className="text-sm text-rose-700">
              {state.error}
            </p>
          ) : state.savedAt ? (
            <p role="status" className="text-sm text-emerald-700">
              Varyantlar kaydedildi.
            </p>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}
