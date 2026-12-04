import { z } from "zod";

export const offerSchema = z.object({
  minQuantity: z.coerce
    .number({ error: "Adet sayı olmalı." })
    .int({ error: "Adet tam sayı olmalı." })
    .min(2, { error: "Adet en az 2 olmalı." })
    .max(20, { error: "Adet en fazla 20 olabilir." }),
  percent: z.coerce
    .number({ error: "Yüzde sayı olmalı." })
    .int({ error: "Yüzde tam sayı olmalı." })
    .min(1, { error: "İndirim en az %1 olmalı." })
    .max(90, { error: "İndirim en fazla %90 olabilir." }),
  productIds: z
    .array(z.string().trim().min(1))
    .min(1, { error: "En az bir ürün seçin." })
    .max(100, { error: "En fazla 100 ürün seçilebilir." }),
  active: z.boolean(),
});

export function offerIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Teklif kaydedilemedi.";
}
