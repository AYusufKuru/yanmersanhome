"use client";

import Link from "next/link";
import { useActionState, useMemo, useState, type ReactNode } from "react";
import {
  createOffer,
  updateOffer,
} from "@/app/admin/(panel)/teklifler/actions";
import { primaryButton, secondaryButton } from "@/components/admin/admin-ui";
import { submitKeepingValues } from "@/components/admin/confirm-delete";
import { normalMoney } from "@/lib/admin/offer-schema";
import { formatPrice } from "@/lib/format";
import {
  applyOffers,
  offerLabel,
  ruleProblem,
  type OfferKind,
  type OfferRule,
} from "@/lib/offer-rules";

export type OfferEditorValues = {
  id?: string;
  name: string;
  kind: OfferKind;
  scope: "ALL" | "CATEGORIES" | "PRODUCTS";
  minQuantity: string;
  rewardQuantity: string;
  percent: string;
  discountMode: "PERCENT" | "AMOUNT";
  amount: string;
  minSubtotal: string;
  maxApplications: string;
  combinesWithCoupon: boolean;
  startsAt: string;
  endsAt: string;
  active: boolean;
  productIds: string[];
  categoryIds: string[];
};

export type EditorProduct = {
  id: string;
  name: string;
  price: number;
  status: string;
  categoryId: string;
};

export type EditorCategory = {
  id: string;
  name: string;
  parentId: string | null;
};

export const blankOffer: OfferEditorValues = {
  name: "",
  kind: "CHEAPEST_DISCOUNT",
  scope: "ALL",
  minQuantity: "2",
  rewardQuantity: "1",
  percent: "50",
  discountMode: "PERCENT",
  amount: "",
  minSubtotal: "",
  maxApplications: "",
  combinesWithCoupon: true,
  startsAt: "",
  endsAt: "",
  active: true,
  productIds: [],
  categoryIds: [],
};

const kinds: {
  kind: OfferKind;
  title: string;
  text: string;
  icon: ReactNode;
}[] = [
  {
    kind: "CHEAPEST_DISCOUNT",
    title: "En uygun ürüne indirim",
    text: "2. ürüne %50, 3 al 2 öde. İndirim hep sepetteki en düşük fiyatlı ürüne gider.",
    icon: <path d="M4 18h5V9H4zM10 18h5V5h-5zM16 18h4v-5h-4zM16 9l2 2 3-4" />,
  },
  {
    kind: "QUANTITY_PERCENT",
    title: "Adet indirimi",
    text: "Belirli adetten fazla alana, kampanyadaki tüm ürünlerde yüzde indirim.",
    icon: (
      <path d="M5 19 19 5M7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM16.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" />
    ),
  },
  {
    kind: "BUNDLE_PRICE",
    title: "Set fiyatı",
    text: "Seçili ürünlerden belirli adet sabit bir fiyata: 3 ürün ₺1.000.",
    icon: (
      <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5zM4 8.5l8 4.5 8-4.5M12 13v7" />
    ),
  },
  {
    kind: "SPEND_DISCOUNT",
    title: "Tutar indirimi",
    text: "Kampanyadaki ürünlerden belirli tutarı geçene yüzde ya da TL indirim.",
    icon: (
      <path d="M4 7h16v10H4zM8 12h.01M16 12h.01M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
    ),
  },
];

const presets: { label: string; values: Partial<OfferEditorValues> }[] = [
  {
    label: "2. ürüne %50",
    values: {
      kind: "CHEAPEST_DISCOUNT",
      minQuantity: "2",
      rewardQuantity: "1",
      percent: "50",
    },
  },
  {
    label: "3 al 2 öde",
    values: {
      kind: "CHEAPEST_DISCOUNT",
      minQuantity: "3",
      rewardQuantity: "1",
      percent: "100",
    },
  },
  {
    label: "2 alana 2.si bedava",
    values: {
      kind: "CHEAPEST_DISCOUNT",
      minQuantity: "2",
      rewardQuantity: "1",
      percent: "100",
    },
  },
  {
    label: "3 ve üzeri %20",
    values: { kind: "QUANTITY_PERCENT", minQuantity: "3", percent: "20" },
  },
  {
    label: "3 ürün ₺1.000",
    values: { kind: "BUNDLE_PRICE", minQuantity: "3", amount: "1000" },
  },
  {
    label: "₺2.000 üzeri ₺250",
    values: {
      kind: "SPEND_DISCOUNT",
      discountMode: "AMOUNT",
      minSubtotal: "2000",
      amount: "250",
    },
  },
  {
    label: "₺1.500 üzeri %10",
    values: {
      kind: "SPEND_DISCOUNT",
      discountMode: "PERCENT",
      minSubtotal: "1500",
      percent: "10",
    },
  },
];

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-card px-3 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      {children}
    </svg>
  );
}

function Step({
  number,
  title,
  hint,
  children,
}: {
  number: number;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-espresso text-xs font-semibold text-background">
          {number}
        </span>
        <div>
          <h2 className="text-sm font-semibold text-espresso">{title}</h2>
          {hint ? (
            <p className="mt-0.5 text-xs leading-5 text-muted">{hint}</p>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  suffix,
  prefix,
  ...input
}: {
  label: string;
  hint?: string;
  suffix?: string;
  prefix?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1.5 text-sm text-espresso">
      <span className="font-medium">{label}</span>
      <span className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            {prefix}
          </span>
        ) : null}
        <input
          {...input}
          className={`${inputClass} ${prefix ? "pl-8" : ""} ${suffix ? "pr-14" : ""}`}
        />
        {suffix ? (
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
            {suffix}
          </span>
        ) : null}
      </span>
      {hint ? (
        <span className="text-xs leading-5 text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

function Toggle({
  name,
  checked,
  onChange,
  title,
  text,
}: {
  name: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  title: string;
  text: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-line px-3 py-3">
      <span>
        <span className="block text-sm font-medium text-espresso">{title}</span>
        <span className="mt-0.5 block text-xs leading-5 text-muted">
          {text}
        </span>
      </span>
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-line transition peer-checked:bg-espresso peer-focus-visible:ring-2 peer-focus-visible:ring-coffee/40 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-card after:shadow after:transition peer-checked:after:translate-x-5"
      />
    </label>
  );
}

function fold(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u");
}

function kurus(value: string) {
  const normal = normalMoney(value);
  const number = Number(normal);
  return normal === "" || !Number.isFinite(number)
    ? null
    : Math.round(number * 100);
}

function toRule(values: OfferEditorValues): OfferRule {
  const usesAmount =
    values.kind === "BUNDLE_PRICE" ||
    (values.kind === "SPEND_DISCOUNT" && values.discountMode === "AMOUNT");
  return {
    id: "preview",
    name: values.name,
    kind: values.kind,
    productIds: null,
    categoryIds: null,
    minQuantity:
      values.kind === "SPEND_DISCOUNT" ? 2 : Number(values.minQuantity),
    rewardQuantity:
      values.kind === "CHEAPEST_DISCOUNT" ? Number(values.rewardQuantity) : 1,
    percent: usesAmount ? 0 : Number(values.percent),
    amountKurus: usesAmount ? kurus(values.amount) : null,
    minSubtotalKurus:
      values.kind === "SPEND_DISCOUNT" ? kurus(values.minSubtotal) : null,
    maxApplications:
      values.maxApplications === "" ? null : Number(values.maxApplications),
    combinesWithCoupon: values.combinesWithCoupon,
    startsAt: null,
    endsAt: null,
  };
}

function Preview({
  rule,
  sample,
  setSample,
}: {
  rule: OfferRule;
  sample: string;
  setSample: (value: string) => void;
}) {
  const prices = sample
    .split(/[\s;]+/)
    .map((part) => part.replace(/,$/, ""))
    .map((part) => kurus(part.trim()))
    .filter((value): value is number => value !== null && value > 0)
    .slice(0, 12);
  const problem = ruleProblem(rule);
  const result =
    problem === null
      ? applyOffers(
          prices.map((price, index) => ({
            productId: `s${index}`,
            categoryId: "s",
            unitKurus: price,
            quantity: 1,
          })),
          [rule],
          new Date(0),
        )
      : null;
  const total = prices.reduce((sum, price) => sum + price, 0);
  const saving =
    result?.lineDiscounts.reduce((sum, value) => sum + value, 0) ?? 0;

  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <p className="text-xs font-semibold tracking-[0.12em] text-coffee uppercase">
        Örnek sepet
      </p>
      <label className="mt-3 grid gap-1.5 text-xs text-muted">
        Ürün fiyatları (boşlukla ayırın)
        <input
          value={sample}
          onChange={(event) => setSample(event.target.value)}
          className={inputClass}
        />
      </label>
      {problem ? (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 ring-1 ring-amber-200 ring-inset">
          {problem}
        </p>
      ) : (
        <>
          <ul className="mt-3 divide-y divide-line text-sm">
            {prices.map((price, index) => {
              const discount = result?.lineDiscounts[index] ?? 0;
              return (
                <li
                  key={index}
                  className="flex items-center justify-between gap-3 py-1.5"
                >
                  <span className="text-muted">Ürün {index + 1}</span>
                  <span className="tabular-nums">
                    {discount > 0 ? (
                      <>
                        <s className="mr-2 text-xs text-muted">
                          {formatPrice(price / 100)}
                        </s>
                        <span className="font-medium text-success">
                          {formatPrice((price - discount) / 100)}
                        </span>
                      </>
                    ) : (
                      <span className="text-espresso">
                        {formatPrice(price / 100)}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Kampanya indirimi</dt>
              <dd
                className={
                  saving > 0 ? "font-medium text-success" : "text-muted"
                }
              >
                {saving > 0 ? `−${formatPrice(saving / 100)}` : "Uygulanmıyor"}
              </dd>
            </div>
            <div className="flex justify-between font-semibold text-espresso">
              <dt>Ödenecek</dt>
              <dd className="tabular-nums">
                {formatPrice((total - saving) / 100)}
              </dd>
            </div>
          </dl>
        </>
      )}
    </div>
  );
}

function CategoryPicker({
  categories,
  selected,
  toggle,
}: {
  categories: EditorCategory[];
  selected: Set<string>;
  toggle: (id: string) => void;
}) {
  const rows: { category: EditorCategory; depth: number }[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const category of categories.filter(
      (item) => item.parentId === parentId,
    )) {
      rows.push({ category, depth });
      walk(category.id, depth + 1);
    }
  };
  walk(null, 0);

  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {rows.map(({ category, depth }) => (
        <label
          key={category.id}
          style={{ marginLeft: depth * 16 }}
          className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-sm text-espresso has-checked:border-coffee has-checked:bg-cream/60"
        >
          <input
            type="checkbox"
            checked={selected.has(category.id)}
            onChange={() => toggle(category.id)}
            className="h-4 w-4 accent-espresso"
          />
          {category.name}
        </label>
      ))}
      <p className="text-xs leading-5 text-muted sm:col-span-2">
        Alt kategorilerdeki ürünler de kampanyaya girer.
      </p>
    </div>
  );
}

function ProductPicker({
  products,
  categories,
  selected,
  setSelected,
}: {
  products: EditorProduct[];
  categories: EditorCategory[];
  selected: Set<string>;
  setSelected: (next: Set<string>) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const shown = products.filter(
    (product) =>
      (!query || fold(product.name).includes(fold(query))) &&
      (!category || product.categoryId === category) &&
      (!onlySelected || selected.has(product.id)),
  );
  const allShown =
    shown.length > 0 && shown.every((product) => selected.has(product.id));

  return (
    <div className="grid gap-3">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ürün ara"
          className={inputClass}
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className={inputClass}
        >
          <option value="">Tüm kategoriler</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-cream px-2.5 py-1 font-medium text-espresso">
          {selected.size} ürün seçili
        </span>
        <button
          type="button"
          onClick={() => {
            const next = new Set(selected);
            for (const product of shown) {
              if (allShown) {
                next.delete(product.id);
              } else {
                next.add(product.id);
              }
            }
            setSelected(next);
          }}
          className="rounded-full border border-line px-2.5 py-1 text-espresso hover:border-coffee"
        >
          {allShown ? "Görünenleri kaldır" : "Görünenlerin hepsini seç"}
        </button>
        <label className="inline-flex items-center gap-1.5 text-muted">
          <input
            type="checkbox"
            checked={onlySelected}
            onChange={(event) => setOnlySelected(event.target.checked)}
            className="accent-espresso"
          />
          Yalnızca seçilenler
        </label>
      </div>
      <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-lg border border-line">
        {shown.length === 0 ? (
          <li className="px-3 py-6 text-center text-sm text-muted">
            Ürün bulunamadı.
          </li>
        ) : (
          shown.map((product) => (
            <li key={product.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-cream/40">
                <input
                  type="checkbox"
                  checked={selected.has(product.id)}
                  onChange={() => {
                    const next = new Set(selected);
                    if (next.has(product.id)) {
                      next.delete(product.id);
                    } else {
                      next.add(product.id);
                    }
                    setSelected(next);
                  }}
                  className="h-4 w-4 accent-espresso"
                />
                <span className="min-w-0 flex-1 truncate text-espresso">
                  {product.name}
                  {product.status === "ACTIVE" ? null : (
                    <span className="ml-2 rounded bg-line/60 px-1.5 py-0.5 text-[11px] text-muted">
                      taslak
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-muted tabular-nums">
                  {formatPrice(product.price)}
                </span>
              </label>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

export function OfferEditor({
  initial,
  products,
  categories,
}: {
  initial: OfferEditorValues;
  products: EditorProduct[];
  categories: EditorCategory[];
}) {
  const editing = Boolean(initial.id);
  const [state, action, pending] = useActionState(
    editing ? updateOffer : createOffer,
    {},
  );
  const [values, setValues] = useState(initial);
  const [products_, setProducts] = useState(() => new Set(initial.productIds));
  const [categories_, setCategories] = useState(
    () => new Set(initial.categoryIds),
  );
  const [sample, setSample] = useState("1.000 600 400 250");
  const set = <K extends keyof OfferEditorValues>(
    key: K,
    value: OfferEditorValues[K],
  ) => setValues((current) => ({ ...current, [key]: value }));

  const rule = useMemo(() => toRule(values), [values]);
  const label = ruleProblem(rule) ? null : offerLabel({ ...rule, name: "" });
  const scopeText =
    values.scope === "ALL"
      ? "Tüm ürünler"
      : values.scope === "CATEGORIES"
        ? `${categories_.size} kategori`
        : `${products_.size} ürün`;
  const repeatable =
    values.kind === "CHEAPEST_DISCOUNT" ||
    values.kind === "BUNDLE_PRICE" ||
    (values.kind === "SPEND_DISCOUNT" && values.discountMode === "AMOUNT");

  return (
    <form
      action={action}
      onSubmit={(event) => submitKeepingValues(event, action)}
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input type="hidden" name="kind" value={values.kind} />
      <input type="hidden" name="scope" value={values.scope} />
      <input type="hidden" name="discountMode" value={values.discountMode} />
      {values.scope === "PRODUCTS"
        ? [...products_].map((id) => (
            <input key={id} type="hidden" name="productId" value={id} />
          ))
        : null}
      {values.scope === "CATEGORIES"
        ? [...categories_].map((id) => (
            <input key={id} type="hidden" name="categoryId" value={id} />
          ))
        : null}

      <div className="flex min-w-0 flex-col gap-4">
        <Step
          number={1}
          title="Kampanya türü"
          hint="Hazır bir şablonla başlayabilir, sonra değerleri değiştirebilirsiniz."
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  setValues((current) => ({ ...current, ...preset.values }))
                }
                className="rounded-full border border-line bg-cream/40 px-3 py-1.5 text-xs text-espresso transition hover:border-coffee hover:bg-cream"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {kinds.map((item) => {
              const chosen = values.kind === item.kind;
              return (
                <button
                  key={item.kind}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => set("kind", item.kind)}
                  className={`flex gap-3 rounded-xl border p-3 text-left transition ${
                    chosen
                      ? "border-espresso bg-cream/60 ring-1 ring-espresso"
                      : "border-line hover:border-coffee/50"
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                      chosen
                        ? "bg-espresso text-background"
                        : "bg-cream text-coffee"
                    }`}
                  >
                    <Icon>{item.icon}</Icon>
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-espresso">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-muted">
                      {item.text}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Step>

        <Step number={2} title="Kural">
          <div className="grid gap-4 sm:grid-cols-2">
            {values.kind === "CHEAPEST_DISCOUNT" ? (
              <>
                <Field
                  label="Kaç ürün alınca"
                  name="minQuantity"
                  inputMode="numeric"
                  value={values.minQuantity}
                  onChange={(event) => set("minQuantity", event.target.value)}
                  suffix="ürün"
                  hint="Farklı ürünler birlikte sayılır."
                />
                <Field
                  label="Kaçı indirimli"
                  name="rewardQuantity"
                  inputMode="numeric"
                  value={values.rewardQuantity}
                  onChange={(event) =>
                    set("rewardQuantity", event.target.value)
                  }
                  suffix="ürün"
                  hint="Her zaman en düşük fiyatlı olanlar."
                />
                <Field
                  label="İndirim"
                  name="percent"
                  inputMode="numeric"
                  value={values.percent}
                  onChange={(event) => set("percent", event.target.value)}
                  prefix="%"
                  hint="100 yazarsanız ürün bedava olur."
                />
              </>
            ) : null}
            {values.kind === "QUANTITY_PERCENT" ? (
              <>
                <Field
                  label="En az kaç ürün"
                  name="minQuantity"
                  inputMode="numeric"
                  value={values.minQuantity}
                  onChange={(event) => set("minQuantity", event.target.value)}
                  suffix="ürün"
                />
                <Field
                  label="İndirim"
                  name="percent"
                  inputMode="numeric"
                  value={values.percent}
                  onChange={(event) => set("percent", event.target.value)}
                  prefix="%"
                  hint="Kampanyadaki tüm ürünlere uygulanır."
                />
              </>
            ) : null}
            {values.kind === "BUNDLE_PRICE" ? (
              <>
                <Field
                  label="Set adedi"
                  name="minQuantity"
                  inputMode="numeric"
                  value={values.minQuantity}
                  onChange={(event) => set("minQuantity", event.target.value)}
                  suffix="ürün"
                />
                <Field
                  label="Set fiyatı"
                  name="amount"
                  inputMode="decimal"
                  value={values.amount}
                  onChange={(event) => set("amount", event.target.value)}
                  prefix="₺"
                  hint="Set en pahalı ürünlerle kurulur; normal fiyattan ucuzsa uygulanır."
                />
              </>
            ) : null}
            {values.kind === "SPEND_DISCOUNT" ? (
              <>
                <Field
                  label="Alışveriş tutarı en az"
                  name="minSubtotal"
                  inputMode="decimal"
                  value={values.minSubtotal}
                  onChange={(event) => set("minSubtotal", event.target.value)}
                  prefix="₺"
                  hint="Kampanyadaki ürünlerin toplamı."
                />
                <div className="grid gap-1.5 text-sm text-espresso">
                  <span className="font-medium">İndirim şekli</span>
                  <div className="grid grid-cols-2 rounded-lg border border-line p-1">
                    {(
                      [
                        ["PERCENT", "Yüzde"],
                        ["AMOUNT", "Tutar (₺)"],
                      ] as const
                    ).map(([mode, text]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => set("discountMode", mode)}
                        className={`h-8 rounded-md text-sm transition ${
                          values.discountMode === mode
                            ? "bg-espresso text-background"
                            : "text-espresso hover:bg-cream"
                        }`}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
                {values.discountMode === "PERCENT" ? (
                  <Field
                    label="İndirim"
                    name="percent"
                    inputMode="numeric"
                    value={values.percent}
                    onChange={(event) => set("percent", event.target.value)}
                    prefix="%"
                  />
                ) : (
                  <Field
                    label="İndirim tutarı"
                    name="amount"
                    inputMode="decimal"
                    value={values.amount}
                    onChange={(event) => set("amount", event.target.value)}
                    prefix="₺"
                  />
                )}
              </>
            ) : null}
            {repeatable ? (
              <Field
                label={
                  values.kind === "SPEND_DISCOUNT"
                    ? "Her tutar katında tekrar (en fazla)"
                    : "Siparişte en fazla kaç kez"
                }
                name="maxApplications"
                inputMode="numeric"
                placeholder={
                  values.kind === "SPEND_DISCOUNT" ? "1" : "Sınırsız"
                }
                value={values.maxApplications}
                onChange={(event) => set("maxApplications", event.target.value)}
                hint={
                  values.kind === "SPEND_DISCOUNT"
                    ? "Örn. 3 yazarsanız ₺6.000'lik sepette indirim 3 kez uygulanır."
                    : "Boş bırakırsanız her grup için tekrar uygulanır."
                }
              />
            ) : null}
          </div>
        </Step>

        <Step number={3} title="Hangi ürünlerde geçerli">
          <div className="mb-4 grid grid-cols-3 rounded-lg border border-line p-1">
            {(
              [
                ["ALL", "Tüm ürünler"],
                ["CATEGORIES", "Kategoriler"],
                ["PRODUCTS", "Seçili ürünler"],
              ] as const
            ).map(([scope, text]) => (
              <button
                key={scope}
                type="button"
                onClick={() => set("scope", scope)}
                className={`h-9 rounded-md text-sm transition ${
                  values.scope === scope
                    ? "bg-espresso text-background"
                    : "text-espresso hover:bg-cream"
                }`}
              >
                {text}
              </button>
            ))}
          </div>
          {values.scope === "ALL" ? (
            <p className="text-sm leading-6 text-muted">
              Mağazadaki bütün ürünler kampanyaya girer; farklı ürünler birlikte
              sayılır.
            </p>
          ) : null}
          {values.scope === "CATEGORIES" ? (
            <CategoryPicker
              categories={categories}
              selected={categories_}
              toggle={(id) => {
                const next = new Set(categories_);
                if (next.has(id)) {
                  next.delete(id);
                } else {
                  next.add(id);
                }
                setCategories(next);
              }}
            />
          ) : null}
          {values.scope === "PRODUCTS" ? (
            <ProductPicker
              products={products}
              categories={categories}
              selected={products_}
              setSelected={setProducts}
            />
          ) : null}
        </Step>

        <Step number={4} title="Ayarlar">
          <div className="grid gap-4">
            <Field
              label="Müşterinin göreceği ad (isteğe bağlı)"
              name="name"
              maxLength={60}
              value={values.name}
              placeholder={label ?? "Örn. Yılbaşı fırsatı"}
              onChange={(event) => set("name", event.target.value)}
              hint="Boş bırakırsanız kuraldan otomatik yazılır."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Başlangıç (isteğe bağlı)"
                name="startsAt"
                type="datetime-local"
                value={values.startsAt}
                onChange={(event) => set("startsAt", event.target.value)}
              />
              <Field
                label="Bitiş (isteğe bağlı)"
                name="endsAt"
                type="datetime-local"
                value={values.endsAt}
                onChange={(event) => set("endsAt", event.target.value)}
              />
            </div>
            <Toggle
              name="combinesWithCoupon"
              checked={values.combinesWithCoupon}
              onChange={(value) => set("combinesWithCoupon", value)}
              title="Kuponla birlikte kullanılabilir"
              text="Kapalıysa kupon, bu kampanyaya giren ürünlere ayrıca indirim yapmaz."
            />
            <Toggle
              name="active"
              checked={values.active}
              onChange={(value) => set("active", value)}
              title="Yayında"
              text="Kapalı kampanya kaydedilir ama mağazada uygulanmaz."
            />
          </div>
        </Step>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-xl border border-espresso/20 bg-espresso p-4 text-background">
          <p className="text-[11px] tracking-[0.14em] text-background/60 uppercase">
            Müşteri bunu görür
          </p>
          <p className="font-display mt-1.5 text-xl leading-snug">
            {values.name.trim() || label || "Kuralı tamamlayın"}
          </p>
          <ul className="mt-3 space-y-1 text-xs text-background/75">
            <li>{scopeText}</li>
            <li>
              {values.startsAt || values.endsAt
                ? `${values.startsAt ? values.startsAt.replace("T", " ") : "Şimdiden"} → ${
                    values.endsAt ? values.endsAt.replace("T", " ") : "süresiz"
                  }`
                : "Süresiz"}
            </li>
            <li>
              {values.combinesWithCoupon
                ? "Kuponla birlikte geçerli"
                : "Kuponla birleşmez"}
            </li>
            <li>
              {values.active
                ? "Kaydedince yayında"
                : "Taslak olarak kaydedilir"}
            </li>
          </ul>
        </div>
        <Preview rule={rule} sample={sample} setSample={setSample} />
        {state.error ? (
          <p
            role="alert"
            className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
          >
            {state.error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className={`${primaryButton} flex-1 justify-center disabled:opacity-60`}
          >
            {pending
              ? "Kaydediliyor"
              : editing
                ? "Değişiklikleri kaydet"
                : "Kampanyayı oluştur"}
          </button>
          <Link href="/admin/teklifler" className={secondaryButton}>
            Vazgeç
          </Link>
        </div>
      </aside>
    </form>
  );
}
