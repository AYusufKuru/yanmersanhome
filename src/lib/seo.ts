import type { Metadata } from "next";

export const siteName = "Yanmersanhome";
export const siteDescription =
  "Mermer, ahşap ve kişisel ürünler. Evde uzun süre kalan, sade parçalar.";

/** Shared when a page has no picture of its own (1280×720 store banner). */
export const defaultShareImage = {
  url: "/home/banner-mermer.jpg",
  alt: "Yanmersanhome mermer koleksiyonu",
};

type PageSeo = {
  /** Shown as "title · Yanmersanhome"; pass `absolute` to skip the suffix. */
  title: string | { absolute: string };
  description: string;
  /** Path of the canonical URL, resolved against metadataBase. */
  path: string;
  image?: { url: string; alt: string } | null;
};

/**
 * Complete metadata for a public page. Next merges metadata shallowly, so a
 * page that sets only part of `openGraph` would drop siteName and locale.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
}: PageSeo): Metadata {
  const shareTitle = typeof title === "string" ? title : title.absolute;
  const picture = image ?? defaultShareImage;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      siteName,
      title: shareTitle,
      description,
      url: path,
      images: [{ url: picture.url, alt: picture.alt }],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [picture.url],
    },
  };
}

/**
 * Search copy for category pages whose database text is empty or misleading.
 * The "mermer" section holds porcelain-stone and quartz-stone products with a
 * marble-like look, not natural marble, so the copy must say so.
 */
export const categorySeoDefaults: Record<
  string,
  { title: string; description: string; heading: string; intro: string }
> = {
  mermer: {
    title: "Mermer Görünümlü Tepsi ve Kesme Tahtası",
    description:
      "Mermer görünümlü porselen taş sunum tepsisi, kesme tahtası, lokumluk ve sunumluk setleri. Kişiye özel söz ve nişan tepsileri. KDV dahil fiyatlar.",
    heading: "Mermer görünümlü porselen taş ürünler",
    intro:
      "Porselen taştan sunum tepsisi, kesme tahtası, lokumluk ve sunumluk setleri. Ürünler gerçek mermer değil, porselen taş ve kuvars taştan üretilir; mermer görünümlü modeller bu bölümde toplanır.",
  },
};

/**
 * Search copy for single products, by slug. Used over the admin-entered SEO
 * text. Only for products whose stored data confirms the wording: these are
 * porcelain stone with white and grey veins (marble-like, not marble).
 */
export const productSeoDefaults: Record<
  string,
  { title: string; description: string }
> = {
  "buyuk-boy-beyaz-porselen-tas-kesme-tahtasi-35x20": {
    title: "Büyük Boy Mermer Görünümlü Kesme Tahtası 35x20 cm",
    description:
      "Beyaz zemin üzerinde gri damar desenli, mermer görünümlü porselen taş kesme tahtası. 35×20 cm, 1,2 cm kalınlık, gözeneksiz yüzey. El yapımı.",
  },
  "sapli-beyaz-porselen-kesme-tahtasi-35x20": {
    title: "Saplı Mermer Görünümlü Sunum ve Kesme Tahtası 35x20 cm",
    description:
      "Saplı, asma delikli, mermer görünümlü porselen taş sunum ve kesme tahtası. Beyaz zemin, gri damar; 35×20 cm. Peynir ve kahvaltı sunumu için.",
  },
};

/**
 * Admin-entered search titles sometimes end in the brand ("… | YanmersanHome")
 * while the root layout adds " · Yanmersanhome" again. Drop the typed one so
 * the brand shows once.
 */
export function withoutBrand(title: string) {
  const clean = title
    .replace(/\s*[|·\-–—]\s*yanmersan\s*home\s*$/iu, "")
    .trim();
  return clean || title.trim();
}

/**
 * Placeholder alt texts ("Ürün görseli") tell search engines and screen
 * readers nothing; treat them as empty so the product name is used instead.
 */
const placeholderAlt =
  /^(ürün\s*)?(görsel(i)?|resim|fotoğraf|image|photo)(\s*\d+)?$/u;

export function usefulAlt(alt: string) {
  // Admin text may arrive decomposed ("U" + "¨"), with invisible characters,
  // in capitals with Turkish "İ", or with a closing full stop.
  const clean = alt
    .normalize("NFC")
    .replace(/[​-‍⁠﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const bare = clean.replace(/[.,:;!]+$/, "");
  const placeholder =
    placeholderAlt.test(bare.toLocaleLowerCase("tr")) ||
    placeholderAlt.test(bare.toLowerCase());
  return placeholder ? "" : clean;
}

/**
 * Joins the given texts until the description is long enough to be useful
 * in search results (about 120 characters), then clips it.
 */
export function buildDescription(parts: (string | null | undefined)[]) {
  let text = "";
  for (const part of parts) {
    const clean = part?.replace(/\s+/g, " ").trim();
    if (!clean || text.includes(clean)) {
      continue;
    }
    text = text ? `${text.replace(/[.!?]?$/, ".")} ${clean}` : clean;
    if (text.length >= 120) {
      break;
    }
  }
  return clipDescription(text);
}

/** Plain-text description of at most ~155 characters, cut at a word. */
export function clipDescription(text: string, max = 155) {
  const plain = text.replace(/\s+/g, " ").trim();
  if (plain.length <= max) {
    return plain;
  }
  const cut = plain.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}
