/**
 * Text limits of the product form, shared by the form (counters, pre-submit
 * check) and the server schema, so both say the same thing.
 */
export const productLimits = {
  name: { max: 160, label: "Ürün adı" },
  slug: { max: 80, label: "Kısa adres" },
  summary: { max: 300, label: "Kısa açıklama" },
  description: { max: 8000, label: "Açıklama" },
  details: { max: 4000, label: "Ürün bilgileri" },
  seoTitle: { max: 160, label: "SEO başlığı" },
  seoDescription: { max: 300, label: "SEO açıklaması" },
} as const;

export type LimitedField = keyof typeof productLimits;

export const maxStock = 1_000_000;

/** Favourite/cart counts copied from another platform. */
export const maxExternalCount = 10_000_000;

export function tooLongMessage(field: LimitedField) {
  const { max, label } = productLimits[field];
  return `${label} en fazla ${max.toLocaleString("tr-TR")} karakter olabilir.`;
}

/** First field over its limit, with the message to show, or null. */
export function firstTooLong(values: Partial<Record<LimitedField, string>>) {
  for (const field of Object.keys(productLimits) as LimitedField[]) {
    const value = values[field];
    if (value !== undefined && value.trim().length > productLimits[field].max) {
      return tooLongMessage(field);
    }
  }
  return null;
}
