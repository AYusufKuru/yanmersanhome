import { cache } from "react";
import "server-only";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { activeProvider, localPreview } from "@/lib/payments/providers";
import { seller } from "@/lib/seller";

function filled(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function lira(value: { toString(): string } | null | undefined) {
  return value === null || value === undefined
    ? null
    : Number(value.toString());
}

/** The single site-settings row, read once per request and shared. */
export const siteSettings = cache(() =>
  prisma.siteSetting.findUnique({ where: { id: "default" } }),
);

/**
 * Seller identity and sales terms from site settings. Empty fields stay null:
 * pages omit them instead of inventing a value.
 */
async function loadSellerProfile() {
  const settings = await siteSettings();

  return {
    brand: filled(settings?.siteName) ?? seller.name,
    site: seller.site,
    email: filled(settings?.email) ?? seller.email,
    phone: filled(settings?.phone) ?? seller.phone,
    legalName: filled(settings?.legalName),
    mersisNo: filled(settings?.mersisNo),
    taxOffice: filled(settings?.taxOffice),
    taxNumber: filled(settings?.taxNumber),
    address: filled(settings?.address) ?? seller.address,
    kepAddress: filled(settings?.kepAddress),
    tradeMark: filled(settings?.tradeMark),
    chamber: filled(settings?.chamber),
    chamberRulesUrl: filled(settings?.chamberRulesUrl),
    shippingFee: lira(settings?.shippingFee) ?? 0,
    freeShippingLimit: lira(settings?.freeShippingLimit),
    minOrderAmount: lira(settings?.minOrderAmount),
  };
}

// Deduplicated within one request (layout, metadata and page share it).
export const getSellerProfile = cache(loadSellerProfile);

export type SellerProfile = Awaited<ReturnType<typeof getSellerProfile>>;

/** One sentence on the shipping fee, matching the checkout quote rules. */
export function shippingSentence(profile: SellerProfile) {
  if (profile.shippingFee <= 0) {
    return "Kargo ücretsizdir.";
  }
  const fee = `Kargo bedeli ${formatPrice(profile.shippingFee)}.`;
  return profile.freeShippingLimit
    ? `${fee} İndirim sonrası ${formatPrice(profile.freeShippingLimit)} ve üzeri siparişlerde kargo ücretsizdir.`
    : fee;
}

/** How payment is taken, stated truthfully for the active provider. */
export function paymentSentence() {
  const provider = activeProvider();
  if (provider === "mock" && !localPreview()) {
    return "Kartla ödeme, iyzico ödeme altyapısı üzerinden alınacaktır. Site şu an test modundadır: test siparişlerinde kart bilgisi istenmez, para çekilmez ve satış kurulmuş sayılmaz.";
  }
  const name = provider === "paytr" ? "PayTR" : "iyzico";
  return `Ödeme, kredi veya banka kartıyla ${name} ödeme altyapısı üzerinden alınır. Kart bilgileri bu sitede saklanmaz.`;
}
