import { z } from "zod";

/** Most images one product may have; the admin editor enforces it too. */
export const imageLimit = 8;

export function isLocalImagePath(value: string) {
  return (
    /^\/(?:catalog|uploads)\/[A-Za-z0-9._/-]+$/.test(value) &&
    !value.includes("..")
  );
}

const imageListSchema = z
  .array(
    z.object({
      ref: z.string().max(400),
      alt: z.string().trim().max(200, {
        error: "Görsel açıklaması en fazla 200 karakter olabilir.",
      }),
    }),
  )
  .max(imageLimit, { error: `En fazla ${imageLimit} görsel eklenebilir.` });

export type ImagePlan = {
  keep: { id: string; alt: string; sortOrder: number }[];
  add: { url: string; alt: string; sortOrder: number }[];
};

/**
 * Reads the editor's ordered image list. Each entry is either an image the
 * product already has (`id:<id>`) or a new local file path (`url:<path>`);
 * its position becomes the storefront order, so the first one is the cover.
 */
export function planImages(
  raw: string,
  ownIds: ReadonlySet<string>,
): { plan: ImagePlan } | { error: string } {
  let json: unknown;
  try {
    json = JSON.parse(raw || "[]");
  } catch {
    return { error: "Görsel listesi okunamadı. Sayfayı yenileyin." };
  }
  const parsed = imageListSchema.safeParse(json);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Görsel listesi geçersiz.",
    };
  }

  const plan: ImagePlan = { keep: [], add: [] };
  const seen = new Set<string>();
  for (const [sortOrder, entry] of parsed.data.entries()) {
    if (seen.has(entry.ref)) {
      return { error: "Aynı görsel iki kez eklenmiş." };
    }
    seen.add(entry.ref);
    if (entry.ref.startsWith("id:")) {
      const id = entry.ref.slice(3);
      if (!ownIds.has(id)) {
        return {
          error: "Görsel bulunamadı. Sayfayı yenileyip tekrar deneyin.",
        };
      }
      plan.keep.push({ id, alt: entry.alt, sortOrder });
    } else if (entry.ref.startsWith("url:")) {
      const url = entry.ref.slice(4).trim();
      if (!isLocalImagePath(url)) {
        return { error: "Görsel yolu /catalog veya /uploads ile başlamalı." };
      }
      plan.add.push({ url, alt: entry.alt, sortOrder });
    } else {
      return { error: "Görsel listesi geçersiz." };
    }
  }
  return { plan };
}
