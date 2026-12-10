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
