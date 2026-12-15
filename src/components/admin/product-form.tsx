"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import {
  discardAdminImages,
  storeAdminImage,
  type FormState,
} from "@/app/admin/(panel)/urunler/actions";
import { useAdminToast } from "@/components/admin/admin-toast";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import {
  ProductImages,
  type ImageItem,
} from "@/components/admin/product-images";
import { shrinkImage } from "@/components/admin/shrink-image";
import { productStatusLabel } from "@/lib/admin/labels";
import { imageLimit } from "@/lib/admin/product-images";
import {
  firstTooLong,
  maxExternalCount,
  maxStock,
  productLimits,
} from "@/lib/admin/product-limits";

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-card px-3 text-base text-espresso outline-none transition placeholder:text-muted/70 focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm";

const areaClass =
  "min-h-24 w-full rounded-lg border border-line bg-card px-3 py-2 text-base leading-6 text-espresso outline-none transition placeholder:text-muted/70 focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm";

export type ProductFormValues = {
  name: string;
  slug: string;
  summary: string;
  description: string;
  details: string;
  defaultWidth: string;
  defaultHeight: string;
  areaIncrease: string;
  areaDecrease: string;
  price: string;
  compareAtPrice: string;
  sku: string;
  stock: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  featured: boolean;
  categoryId: string;
  seoTitle: string;
  seoDescription: string;
  externalSource: string;
  externalCarts: string;
  externalWishlists: string;
  images: { id: string; url: string; alt: string }[];
};

type CategoryOption = { id: string; name: string };

type ProductAction = (
  state: FormState,
  formData: FormData,
) => Promise<FormState>;

async function unusedDelete(): Promise<FormState> {
  return {};
}

const statusHint: Record<ProductFormValues["status"], string> = {
  ACTIVE: "Mağazada görünür ve satın alınabilir.",
  DRAFT: "Yalnızca panelde görünür; hazırlarken kullanın.",
  ARCHIVED: "Satıştan kalktı; mağazada listelenmez.",
};

function Section({
  title,
  hint,
  aside,
  children,
}: {
  title: string;
  hint?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-card p-4 sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-espresso">{title}</h2>
          {hint ? (
            <p className="mt-1 text-xs leading-5 text-muted">{hint}</p>
          ) : null}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Label({
  text,
  hint,
  counter,
  children,
}: {
  text: string;
  hint?: ReactNode;
  counter?: { value: number; max: number };
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm text-espresso">
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{text}</span>
        {counter ? (
          <span
            className={`text-xs tabular-nums ${
              counter.value > counter.max ? "text-danger" : "text-muted"
            }`}
          >
            {counter.value}/{counter.max}
          </span>
        ) : null}
      </span>
      {children}
      {hint ? (
        <span className="text-xs leading-5 text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

function Input({
  prefix,
  suffix,
  ...props
}: {
  prefix?: string;
  suffix?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  if (!prefix && !suffix) {
    return <input {...props} className={inputClass} />;
  }
  return (
    <span className="relative block">
      {prefix ? (
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">
          {prefix}
        </span>
      ) : null}
      <input
        {...props}
        className={`${inputClass} ${prefix ? (prefix.length > 2 ? "pl-14" : "pl-7") : ""} ${suffix ? "pr-14" : ""}`}
      />
      {suffix ? (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
          {suffix}
        </span>
      ) : null}
    </span>
  );
}

function Area(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea {...props} className={`${areaClass} ${props.className ?? ""}`} />
  );
}

export function ProductForm({
  action,
  values,
  categories,
  submitLabel,
  purpose,
  deleteAction,
}: {
  action: ProductAction;
  values: ProductFormValues;
  categories: CategoryOption[];
  submitLabel: string;
  purpose: "create" | "edit";
  deleteAction?: ProductAction;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [deleteState, deleteFormAction, deletePending] = useActionState(
    deleteAction ?? unusedDelete,
    {},
  );
  const [preparing, setPreparing] = useState<string | null>(null);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"save" | "delete" | null>(null);
  const [images, setImages] = useState<ImageItem[]>(() =>
    values.images.map((image) => ({
      key: image.id,
      ref: `id:${image.id}`,
      src: image.url,
      file: null,
      alt: image.alt,
    })),
  );
  const [name, setName] = useState(values.name);
  const [slug, setSlug] = useState(values.slug);
  const [summary, setSummary] = useState(values.summary);
  const [description, setDescription] = useState(values.description);
  const [details, setDetails] = useState(values.details);
  const [seoTitle, setSeoTitle] = useState(values.seoTitle);
  const [seoDescription, setSeoDescription] = useState(values.seoDescription);
  const [status, setStatus] = useState(values.status);
  const uploaded = useRef<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const toasted = useRef<string | null>(null);
  const notify = useAdminToast();
  const message = prepareError ?? state.error ?? deleteState.error;
  const busy = pending || preparing !== null || deletePending;

  useEffect(() => {
    if (!message || toasted.current === message) {
      return;
    }
    toasted.current = message;
    notify(message, "err");
  }, [message, notify]);

  useEffect(() => {
    if (pending || !state.error || uploaded.current.length === 0) {
      return;
    }
    const urls = uploaded.current;
    uploaded.current = [];
    void discardAdminImages(urls);
  }, [pending, state.error]);

  function beginSave() {
    const form = formRef.current;
    if (!form) {
      return;
    }
    const formData = new FormData(form);
    setConfirm(null);
    setPrepareError(null);
    toasted.current = null;
    const fresh = images.filter((item) => item.file).length;
    setPreparing(
      fresh > 0 ? `Görseller yükleniyor 0/${fresh}` : "Kaydediliyor",
    );
    void (async () => {
      const list: { ref: string; alt: string }[] = [];
      const savedUrls: string[] = [];
      for (const item of images) {
        if (!item.file) {
          list.push({ ref: item.ref ?? "", alt: item.alt });
          continue;
        }
        const next = await shrinkImage(item.file);
        if (next.size > 3_500_000) {
          await discardAdminImages(savedUrls);
          setPrepareError(
            "Bir görsel küçültüldükten sonra hâlâ çok büyük. Onu çıkarıp yeniden deneyin.",
          );
          setPreparing(null);
          return;
        }
        const body = new FormData();
        body.set("file", next);
        const saved = await storeAdminImage(body);
        if (!saved.url) {
          await discardAdminImages(savedUrls);
          setPrepareError(saved.error ?? "Görsel kaydedilemedi.");
          setPreparing(null);
          return;
        }
        savedUrls.push(saved.url);
        formData.append("uploadedUrl", saved.url);
        list.push({ ref: `url:${saved.url}`, alt: item.alt });
        setPreparing(`Görseller yükleniyor ${savedUrls.length}/${fresh}`);
      }
      formData.set("imageList", JSON.stringify(list));
      uploaded.current = savedUrls;
      setPreparing(null);
      startTransition(() => {
        formAction(formData);
      });
    })();
  }

  function beginDelete() {
    setConfirm(null);
    startTransition(() => {
      deleteFormAction(new FormData());
    });
  }

  const saveCopy =
    purpose === "create"
      ? {
          title: "Ürün eklensin mi?",
          text: "Onaylarsan ürün kaydı tamamlanır.",
          confirmLabel: "Ekle",
        }
      : {
          title: "Değişiklikler kaydedilsin mi?",
          text: "Onaylarsan bu üründeki değişiklikler kaydedilir.",
          confirmLabel: "Kaydet",
        };

  const saveText = preparing ?? (pending ? "Kaydediliyor" : submitLabel);
  const previewTitle = seoTitle.trim() || name.trim() || "Ürün adı";
  const previewText =
    seoDescription.trim() ||
    summary.trim() ||
    "Arama sonuçlarında görünecek kısa açıklama.";
  const previewSlug = slug.trim() || "urun-adi";

  return (
    <form
      ref={formRef}
      action={formAction}
      className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]"
      onSubmit={(event) => {
        event.preventDefault();
        // Stop over-long text here, in Turkish, before the confirm dialog;
        // the server checks the same limits.
        const tooLong = firstTooLong({
          name,
          slug,
          summary,
          description,
          details,
          seoTitle,
          seoDescription,
        });
        if (tooLong) {
          notify(tooLong, "err");
          return;
        }
        setConfirm("save");
      }}
    >
      <div className="flex min-w-0 flex-col gap-5">
        <Section title="Temel bilgiler">
          <div className="grid gap-4">
            <Label
              text="Ürün adı"
              counter={{ value: name.length, max: productLimits.name.max }}
            >
              <Input
                name="name"
                required
                maxLength={productLimits.name.max}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Örn. Carrara mermer sehpa"
              />
            </Label>
            <Label
              text="Kısa adres"
              hint="Boş bırakırsanız ürün adından üretilir."
            >
              <Input
                name="slug"
                prefix="/urun/"
                maxLength={productLimits.slug.max}
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                placeholder="carrara-mermer-sehpa"
              />
            </Label>
            <Label
              text="Kısa açıklama"
              hint="Ürün adının altında ve listelerde görünür."
              counter={{
                value: summary.length,
                max: productLimits.summary.max,
              }}
            >
              <Area
                name="summary"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                className="min-h-20"
              />
            </Label>
            <Label
              text="Açıklama"
              counter={{
                value: description.length,
                max: productLimits.description.max,
              }}
            >
              <Area
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="min-h-36"
              />
            </Label>
            <Label
              text="Ürün bilgileri"
              hint="Her satıra bir bilgi yazın. İki nokta üst üste etiketi değerden ayırır."
              counter={{
                value: details.length,
                max: productLimits.details.max,
              }}
            >
              <Area
                name="details"
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder={"Malzeme: Porselen\nÖlçü: 30 × 20 cm"}
              />
            </Label>
          </div>
        </Section>

        <Section
          title="Görseller"
          hint="Karışık yükleyin, sonra sürükleyerek sıralayın."
          aside={
            <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-xs text-muted tabular-nums">
              {images.length}/{imageLimit}
            </span>
          }
        >
          <ProductImages items={images} setItems={setImages} disabled={busy} />
        </Section>

        <Section
          title="Ölçü ve cm² fiyatı"
          hint="Satış fiyatı varsayılan ölçüye aittir. Müşteri büyütünce fazla cm² büyüme tutarıyla eklenir, küçültünce eksik cm² küçülme tutarıyla düşer. Ölçüsüz ürünlerde en ve boyu boş bırakın."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Label text="Varsayılan en">
              <Input
                name="defaultWidth"
                type="number"
                min={0}
                max={400}
                suffix="cm"
                defaultValue={values.defaultWidth}
              />
            </Label>
            <Label text="Varsayılan boy">
              <Input
                name="defaultHeight"
                type="number"
                min={0}
                max={400}
                suffix="cm"
                defaultValue={values.defaultHeight}
              />
            </Label>
            <Label text="Büyüme tutarı">
              <Input
                name="areaIncrease"
                required
                inputMode="decimal"
                prefix="₺"
                suffix="/ cm²"
                defaultValue={values.areaIncrease}
                placeholder="0,00"
              />
            </Label>
            <Label text="Küçülme tutarı">
              <Input
                name="areaDecrease"
                required
                inputMode="decimal"
                prefix="₺"
                suffix="/ cm²"
                defaultValue={values.areaDecrease}
                placeholder="0,00"
              />
            </Label>
          </div>
        </Section>

        <Section
          title="Arama motoru görünümü"
          hint="Boş bırakırsanız ürün adı ve kısa açıklama kullanılır."
        >
          <div className="mb-5 rounded-lg border border-line bg-background p-4">
            <p className="truncate text-xs text-muted">
              yanmersanhome › urun › {previewSlug}
            </p>
            <p className="mt-1 truncate text-lg leading-snug text-[#1a0dab]">
              {previewTitle}
            </p>
            <p className="mt-1 line-clamp-2 text-sm leading-5 text-muted">
              {previewText}
            </p>
          </div>
          <div className="grid gap-4">
            <Label
              text="SEO başlığı"
              counter={{ value: seoTitle.length, max: 60 }}
            >
              <Input
                name="seoTitle"
                maxLength={productLimits.seoTitle.max}
                value={seoTitle}
                onChange={(event) => setSeoTitle(event.target.value)}
              />
            </Label>
            <Label
              text="SEO açıklaması"
              counter={{ value: seoDescription.length, max: 160 }}
            >
              <Area
                name="seoDescription"
                maxLength={productLimits.seoDescription.max}
                value={seoDescription}
                onChange={(event) => setSeoDescription(event.target.value)}
                className="min-h-20"
              />
            </Label>
          </div>
        </Section>
      </div>

      <aside className="flex flex-col gap-5 xl:sticky xl:top-6">
        <Section title="Yayın">
          <div
            role="radiogroup"
            aria-label="Durum"
            className="grid grid-cols-3 gap-1 rounded-lg bg-background p-1"
          >
            {(["ACTIVE", "DRAFT", "ARCHIVED"] as const).map((value) => (
              <label
                key={value}
                className={`cursor-pointer rounded-md px-2 py-1.5 text-center text-sm transition ${
                  status === value
                    ? "bg-card font-medium text-espresso shadow-sm"
                    : "text-muted hover:text-espresso"
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                  className="sr-only"
                />
                {productStatusLabel[value]}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs leading-5 text-muted">
            {statusHint[status]}
          </p>
          <label className="mt-4 flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-line px-3 py-3">
            <span>
              <span className="block text-sm font-medium text-espresso">
                Öne çıkan
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-muted">
                Ana sayfa kaydırıcısında gösterilir.
              </span>
            </span>
            <input
              name="featured"
              type="checkbox"
              defaultChecked={values.featured}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-line transition peer-checked:bg-espresso peer-focus-visible:ring-2 peer-focus-visible:ring-coffee/40 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-card after:shadow after:transition peer-checked:after:translate-x-5"
            />
          </label>
        </Section>

        <Section title="Fiyat ve stok">
          <div className="grid gap-4">
            <Label text="Kategori">
              <select
                name="categoryId"
                required
                defaultValue={values.categoryId}
                className={inputClass}
              >
                <option value="">Seçin</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Label>
            <Label text="Satış fiyatı" hint="Müşterinin ödeyeceği fiyat.">
              <Input
                name="price"
                required
                inputMode="decimal"
                prefix="₺"
                defaultValue={values.price}
                placeholder="1890,00"
              />
            </Label>
            <Label
              text="İndirimsiz fiyat (isteğe bağlı)"
              hint="Satış fiyatından yüksek yazarsanız üstü çizili gösterilir ve ürün indirimli görünür. Boş bırakırsanız fiyatı düşürdüğünüzde son 30 günün en düşük fiyatı kullanılır."
            >
              <Input
                name="compareAtPrice"
                inputMode="decimal"
                prefix="₺"
                defaultValue={values.compareAtPrice}
                placeholder="2490,00"
              />
            </Label>
            <fieldset className="grid gap-1.5 text-sm text-espresso">
              <legend className="mb-1.5 font-medium">
                Başka platformdaki ilgi (isteğe bağlı)
              </legend>
              {/* The sidebar is narrow: the name gets its own row so the two
                  counts keep room for their digits beside the unit. */}
              <Input
                name="externalSource"
                aria-label="Platform adı"
                defaultValue={values.externalSource}
                placeholder="Platform, ör. Trendyol"
              />
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                <Input
                  name="externalWishlists"
                  type="number"
                  min={0}
                  max={maxExternalCount}
                  suffix="favori"
                  aria-label="Favorisindeki kişi sayısı"
                  defaultValue={values.externalWishlists}
                />
                <Input
                  name="externalCarts"
                  type="number"
                  min={0}
                  max={maxExternalCount}
                  suffix="sepet"
                  aria-label="Sepetindeki kişi sayısı"
                  defaultValue={values.externalCarts}
                />
              </div>
              <span className="text-xs leading-5 text-muted">
                Ürün sayfasında platform adıyla gösterilir: “120 kişinin
                favorisinde (Trendyol)”. Güncel sayıyı istediğiniz sıklıkta
                yazabilirsiniz; boş ya da 0 olan rozet görünmez.
              </span>
            </fieldset>
            <div className="grid grid-cols-[1fr_6.5rem] gap-3">
              <Label text="Stok kodu">
                <Input name="sku" required defaultValue={values.sku} />
              </Label>
              <Label text="Stok">
                <Input
                  name="stock"
                  type="number"
                  min={0}
                  max={maxStock}
                  required
                  suffix="adet"
                  defaultValue={values.stock}
                />
              </Label>
            </div>
          </div>
        </Section>

        <div className="flex flex-col gap-2">
          {message ? (
            <p role="alert" className="text-sm text-danger">
              {message}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className="hidden h-11 items-center justify-center rounded-lg bg-espresso px-5 text-sm font-medium text-background transition hover:bg-coffee disabled:opacity-60 xl:inline-flex"
          >
            {saveText}
          </button>
          {deleteAction ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirm("delete")}
              className="inline-flex h-10 items-center justify-center rounded-lg px-5 text-sm text-danger transition hover:bg-danger/10 disabled:opacity-60"
            >
              {deletePending ? "Siliniyor" : "Ürünü sil"}
            </button>
          ) : null}
        </div>
      </aside>

      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-line bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 xl:hidden">
        <span className="min-w-0 truncate text-sm text-muted">
          {productStatusLabel[status]} · {images.length} görsel
        </span>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-espresso px-5 text-sm font-medium text-background transition hover:bg-coffee disabled:opacity-60"
        >
          {saveText}
        </button>
      </div>

      {confirm === "save" ? (
        <ConfirmDialog
          title={saveCopy.title}
          text={saveCopy.text}
          confirmLabel={saveCopy.confirmLabel}
          tone="coffee"
          pending={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={beginSave}
        />
      ) : null}
      {confirm === "delete" ? (
        <ConfirmDialog
          title="Ürün silinsin mi?"
          text="Bu ürün siteden ve panelden kaldırılır."
          confirmLabel="Sil"
          tone="danger"
          pending={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={beginDelete}
        />
      ) : null}
    </form>
  );
}
