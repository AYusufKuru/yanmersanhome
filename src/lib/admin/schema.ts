import { z } from "zod";
import {
  maxExternalCount,
  maxStock,
  productLimits,
  tooLongMessage,
} from "@/lib/admin/product-limits";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { error: "Ad en az 2 karakter olmalı." })
    .max(120),
  slug: z
    .string()
    .trim()
    .max(80)
    .refine((value) => value === "" || slugPattern.test(value), {
      error: "Kısa adres yalnızca küçük harf, rakam ve tire içerebilir.",
    }),
  description: z.string().trim().max(2000),
  sortOrder: z.coerce
    .number()
    .int()
    .min(0, { error: "Sıra 0 veya daha büyük olmalı." })
    .max(9999),
  parentId: z.string().trim(),
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(300),
  image: z.string().trim(),
});

const money = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s/g, "").replace(",", "."))
  .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), {
    error: "Fiyat geçersiz.",
  })
  .transform((value) => Number(value).toFixed(2))
  .refine((value) => Number(value) > 0 && Number(value) <= 99_999_999.99, {
    error: "Fiyat geçersiz.",
  });

/** Optional: empty means no typed-in pre-discount price. */
const optionalMoney = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s/g, "").replace(",", "."))
  .refine((value) => value === "" || /^\d+(\.\d{1,2})?$/.test(value), {
    error: "İndirimsiz fiyat geçersiz.",
  })
  .transform((value) => (value === "" ? null : Number(value).toFixed(2)))
  .refine((value) => value === null || Number(value) <= 99_999_999.99, {
    error: "İndirimsiz fiyat geçersiz.",
  });

/** Optional whole count copied from another platform; empty means none.
 * Messages name the field, since the form shows only the first issue. */
const optionalCount = (label: string) =>
  z.preprocess(
    (value) => (value === null || value === "" ? null : value),
    z.coerce
      .number({ error: `${label} geçersiz.` })
      .int({ error: `${label} tam sayı olmalı.` })
      .min(0, { error: `${label} negatif olamaz.` })
      .max(maxExternalCount, {
        error: `${label} en fazla ${maxExternalCount.toLocaleString("tr-TR")} olabilir.`,
      })
      .nullable(),
  );

/** Optional: empty or 0 means the product is sold without a size choice. */
const centimeters = z.preprocess(
  (value) => (value === null || value === "" ? 0 : value),
  z.coerce
    .number()
    .int({ error: "Ölçü tam sayı olmalı." })
    .min(0, { error: "Ölçü 1 ile 400 cm arasında olmalı." })
    .max(400, { error: "Ölçü 1 ile 400 cm arasında olmalı." }),
);

const areaRate = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s/g, "").replace(",", "."))
  .refine((value) => /^\d+(\.\d{1,2})?$/.test(value), {
    error: "cm² tutarı geçersiz.",
  })
  .transform((value) => Number(value).toFixed(2))
  .refine((value) => Number(value) >= 0 && Number(value) <= 99_999_999.99, {
    error: "cm² tutarı geçersiz.",
  });

export const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: "Ad en az 2 karakter olmalı." })
      .max(productLimits.name.max, { error: tooLongMessage("name") }),
    slug: z
      .string()
      .trim()
      .max(productLimits.slug.max, { error: tooLongMessage("slug") })
      .refine((value) => value === "" || slugPattern.test(value), {
        error: "Kısa adres yalnızca küçük harf, rakam ve tire içerebilir.",
      }),
    summary: z
      .string()
      .trim()
      .max(productLimits.summary.max, { error: tooLongMessage("summary") }),
    description: z
      .string()
      .trim()
      .max(productLimits.description.max, {
        error: tooLongMessage("description"),
      }),
    details: z
      .string()
      .trim()
      .max(productLimits.details.max, { error: tooLongMessage("details") }),
    price: money,
    compareAtPrice: optionalMoney,
    defaultWidth: centimeters,
    defaultHeight: centimeters,
    areaIncrease: areaRate,
    areaDecrease: areaRate,
    sku: z
      .string()
      .trim()
      .min(2, { error: "Stok kodu gerekli." })
      .max(64, { error: "Stok kodu en fazla 64 karakter olabilir." })
      .regex(/^[A-Za-z0-9-]+$/, {
        error: "Stok kodu harf, rakam ve tire içerebilir.",
      }),
    stock: z.coerce
      .number({ error: "Stok geçersiz." })
      .int({ error: "Stok tam sayı olmalı." })
      .min(0, { error: "Stok negatif olamaz." })
      .max(maxStock, {
        error: `Stok en fazla ${maxStock.toLocaleString("tr-TR")} olabilir.`,
      }),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
    featured: z.boolean(),
    categoryId: z.string().trim().min(1, { error: "Kategori seçin." }),
    seoTitle: z
      .string()
      .trim()
      .max(productLimits.seoTitle.max, { error: tooLongMessage("seoTitle") }),
    seoDescription: z
      .string()
      .trim()
      .max(productLimits.seoDescription.max, {
        error: tooLongMessage("seoDescription"),
      }),
    externalSource: z
      .string()
      .trim()
      .max(40, { error: "Platform adı en fazla 40 karakter olmalı." })
      .transform((value) => (value === "" ? null : value)),
    externalCarts: optionalCount("Sepet sayısı"),
    externalWishlists: optionalCount("Favori sayısı"),
  })
  .refine(
    (value) =>
      value.externalSource !== null ||
      (value.externalCarts === null && value.externalWishlists === null),
    {
      error: "Sepet/favori sayısı girdiyseniz platform adını da yazın.",
      path: ["externalSource"],
    },
  )
  .refine(
    (value) =>
      value.compareAtPrice === null ||
      Number(value.compareAtPrice) > Number(value.price),
    {
      error: "İndirimsiz fiyat, satış fiyatından yüksek olmalı.",
      path: ["compareAtPrice"],
    },
  )
  .refine(
    (value) => (value.defaultWidth === 0) === (value.defaultHeight === 0),
    {
      error:
        "Ölçülü ürünlerde en ve boyu birlikte yazın; ölçüsüz ürünlerde ikisini de boş bırakın.",
    },
  );

export type CategoryInput = z.infer<typeof categorySchema>;
export type ProductInput = z.infer<typeof productSchema>;

export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Bilgiler geçersiz.";
}

export function emptyToNull(value: string) {
  return value === "" ? null : value;
}

/** The variant panel: this product's picker label and the products it links. */
export const variantLinksSchema = z.object({
  label: z
    .string()
    .trim()
    .max(40, { error: "Varyant adı en fazla 40 karakter olabilir." }),
  linked: z
    .array(z.string().trim().min(1).max(40))
    .max(30, { error: "En fazla 30 ürün bağlanabilir." }),
});
