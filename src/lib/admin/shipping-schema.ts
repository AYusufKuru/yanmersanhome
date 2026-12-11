import { z } from "zod";

/** "70", "70,00", "1.250,50" → "70.00"-style string; "" stays "". */
const money = z
  .string()
  .trim()
  .transform((value) => {
    const compact = value.replace(/\s/g, "");
    return compact.includes(",")
      ? compact.replace(/\./g, "").replace(",", ".")
      : compact;
  })
  .refine((value) => value === "" || /^\d{1,9}(\.\d{1,2})?$/.test(value), {
    error: "Tutar geçersiz.",
  });

export const shippingSettingsSchema = z.object({
  shippingFee: money.refine((value) => value !== "", {
    error: "Kargo ücreti girin (ücretsiz kargo için 0).",
  }),
  freeShippingLimit: money,
  minOrderAmount: money,
});

export type ShippingSettingsInput = z.infer<typeof shippingSettingsSchema>;

/** Empty or zero means "not set" for the optional limits. */
export function optionalLimit(value: string) {
  return value === "" || Number(value) <= 0 ? null : Number(value).toFixed(2);
}
