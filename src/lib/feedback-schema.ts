import { z } from "zod";

const slug = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: "Ürün bulunamadı." });

export const reviewSchema = z.object({
  slug,
  rating: z.coerce
    .number({ error: "Puan seçin." })
    .int()
    .min(1, { error: "Puan 1 ile 5 arasında olmalı." })
    .max(5, { error: "Puan 1 ile 5 arasında olmalı." }),
  body: z
    .string()
    .trim()
    .min(10, { error: "Yorum en az 10 karakter olmalı." })
    .max(800, { error: "Yorum en fazla 800 karakter olmalı." }),
});

export const questionSchema = z.object({
  slug,
  body: z
    .string()
    .trim()
    .min(10, { error: "Soru en az 10 karakter olmalı." })
    .max(400, { error: "Soru en fazla 400 karakter olmalı." }),
});

const questionId = z.string().trim().min(1).max(40);

export const questionUpdateSchema = questionSchema.extend({
  questionId,
});

export const answerSchema = z.object({
  slug,
  questionId,
  parentId: z.string().trim().min(1).max(40).optional(),
  body: z
    .string()
    .trim()
    .min(2, { error: "Cevap en az 2 karakter olmalı." })
    .max(800, { error: "Cevap en fazla 800 karakter olmalı." }),
});

export function feedbackIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? "Bilgiler geçersiz.";
}

/** A review the admin copies in by hand from another platform. */
export const importedReviewSchema = z.object({
  productId: z.string().trim().min(1, { error: "Ürün seçin." }).max(64),
  authorName: z
    .string()
    .trim()
    .min(2, { error: "Yazan kişinin adını yazın." })
    .max(60, { error: "Ad en fazla 60 karakter olmalı." }),
  source: z
    .string()
    .trim()
    .max(40, { error: "Platform adı en fazla 40 karakter olmalı." })
    .transform((value) => (value === "" ? null : value)),
  rating: reviewSchema.shape.rating,
  body: z
    .string()
    .trim()
    .min(2, { error: "Yorum en az 2 karakter olmalı." })
    .max(2000, { error: "Yorum en fazla 2000 karakter olmalı." }),
  // The date it was written on the other platform; empty means today.
  date: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), {
      error: "Tarih geçersiz.",
    })
    .transform((value) => (value === "" ? null : new Date(`${value}T12:00:00`)))
    .refine(
      (value) =>
        value === null ||
        (!Number.isNaN(value.getTime()) && value.getTime() <= Date.now()),
      { error: "Tarih bugünden ileri olamaz." },
    ),
});

/** The only host review photos may be copied from by address (Trendyol's CDN). */
const photoHost = "cdn.dsmcdn.com";

/**
 * Normalises a Trendyol review photo address to its 1200px version, or null
 * when it is not an https address on Trendyol's image CDN. The host check
 * keeps the server from fetching arbitrary addresses.
 */
export function reviewPhotoUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== photoHost ||
    url.username ||
    url.password ||
    url.port
  ) {
    return null;
  }
  const path = url.pathname.replace(/^\/mnresize\/\d+\/\d+\//, "/");
  if (!/^\/[\w./-]+\.(jpe?g|png|webp)$/i.test(path) || path.includes("..")) {
    return null;
  }
  return `https://${photoHost}/mnresize/1200/1200${path}`;
}
