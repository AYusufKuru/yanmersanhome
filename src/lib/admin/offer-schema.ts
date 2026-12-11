import { z } from "zod";
import { ruleProblem, type OfferKind } from "@/lib/offer-rules";

export const offerKinds = [
  "CHEAPEST_DISCOUNT",
  "QUANTITY_PERCENT",
  "BUNDLE_PRICE",
  "SPEND_DISCOUNT",
] as const satisfies readonly OfferKind[];

export const offerScopes = ["ALL", "CATEGORIES", "PRODUCTS"] as const;

const whole = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\d{1,3}$/.test(value), {
    error: "Sayı geçersiz.",
  });

/** "250", "250,50", "1.250", "1.250,50" → "1250.50"-style; "" stays "". */
export function normalMoney(value: string) {
  const compact = value.replace(/\s/g, "");
  if (compact.includes(",")) {
    return compact.replace(/\./g, "").replace(",", ".");
  }
  // Dots grouping thousands: "1.250" or "12.500.000".
  return /^\d{1,3}(\.\d{3})+$/.test(compact)
    ? compact.replace(/\./g, "")
    : compact;
}

const money = z
  .string()
  .trim()
  .transform(normalMoney)
  .refine((value) => value === "" || /^\d{1,9}(\.\d{1,2})?$/.test(value), {
    error: "Tutar geçersiz.",
  });

/** datetime-local value, read as Turkey time (UTC+3, no daylight saving). */
const localDate = z
  .string()
  .trim()
  .refine(
    (value) =>
      value === "" ||
      (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) &&
        !Number.isNaN(new Date(`${value}:00+03:00`).getTime())),
    { error: "Tarih geçersiz." },
  )
  .transform((value) => (value ? new Date(`${value}:00+03:00`) : null));

export const offerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .max(60, { error: "Kampanya adı en fazla 60 karakter olabilir." }),
    kind: z.enum(offerKinds, { error: "Kampanya türü seçin." }),
    scope: z.enum(offerScopes, { error: "Kampanyanın ürünlerini seçin." }),
    minQuantity: whole,
    rewardQuantity: whole,
    percent: whole,
    discountMode: z.enum(["PERCENT", "AMOUNT"]),
    amount: money,
    minSubtotal: money,
    maxApplications: whole,
    combinesWithCoupon: z.boolean(),
    startsAt: localDate,
    endsAt: localDate,
    active: z.boolean(),
    productIds: z
      .array(z.string().trim().min(1))
      .max(500, { error: "En fazla 500 ürün seçilebilir." }),
    categoryIds: z.array(z.string().trim().min(1)).max(100),
  })
  .superRefine((value, context) => {
    if (value.scope === "PRODUCTS" && value.productIds.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["productIds"],
        message: "En az bir ürün seçin.",
      });
    }
    if (value.scope === "CATEGORIES" && value.categoryIds.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["categoryIds"],
        message: "En az bir kategori seçin.",
      });
    }
    if (value.startsAt && value.endsAt && value.startsAt >= value.endsAt) {
      context.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Bitiş, başlangıçtan sonra olmalı.",
      });
    }
  });

export type OfferInput = z.infer<typeof offerSchema>;

function kurus(value: string) {
  return value === "" ? null : Math.round(Number(value) * 100);
}

function int(value: string, fallback: number) {
  return value === "" ? fallback : Number(value);
}

/**
 * Database fields for a parsed form, keeping only what the kind uses, or the
 * reason the rule cannot work (checked by the same code that prices carts).
 */
export function offerData(input: OfferInput) {
  const usesAmount =
    input.kind === "BUNDLE_PRICE" ||
    (input.kind === "SPEND_DISCOUNT" && input.discountMode === "AMOUNT");
  const usesPercent = !usesAmount;
  const usesGroups =
    input.kind === "CHEAPEST_DISCOUNT" || input.kind === "BUNDLE_PRICE";

  const data = {
    name: input.name,
    kind: input.kind,
    scope: input.scope,
    minQuantity:
      input.kind === "SPEND_DISCOUNT" ? 2 : int(input.minQuantity, 0),
    rewardQuantity:
      input.kind === "CHEAPEST_DISCOUNT" ? int(input.rewardQuantity, 0) : 1,
    percent: usesPercent ? int(input.percent, 0) : 0,
    amountKurus: usesAmount ? kurus(input.amount) : null,
    minSubtotalKurus:
      input.kind === "SPEND_DISCOUNT" ? kurus(input.minSubtotal) : null,
    maxApplications:
      (usesGroups ||
        (input.kind === "SPEND_DISCOUNT" && input.discountMode === "AMOUNT")) &&
      input.maxApplications !== ""
        ? Number(input.maxApplications)
        : null,
    combinesWithCoupon: input.combinesWithCoupon,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    active: input.active,
  };

  if (data.maxApplications !== null && data.maxApplications < 1) {
    return { error: "Uygulama sınırı en az 1 olmalı." } as const;
  }
  const problem = ruleProblem({
    ...data,
    id: "",
    productIds: null,
    categoryIds: null,
  });
  if (problem) {
    return { error: problem } as const;
  }
  return { data } as const;
}

export function offerIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Kampanya kaydedilemedi.";
}
