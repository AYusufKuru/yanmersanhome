import { z } from "zod";

export const stockAlertSchema = z.object({
  slug: z.string().trim().min(1).max(200),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, { error: "E-posta çok uzun." })
    .pipe(z.email({ error: "Geçerli bir e-posta yazın." })),
});

export const stockAlertIdSchema = z.string().trim().min(1).max(64);
