import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Pure iyzico helpers (no network, no env): request authorization, response
 * signature checks and basket pricing. Kept apart so they can be unit tested.
 */

/** `IYZWSv2` header: HMAC-SHA256(secret, random + path + body), hex. */
export function iyzicoAuthorization(
  apiKey: string,
  secretKey: string,
  path: string,
  body: string,
  random: string,
) {
  const signature = createHmac("sha256", secretKey)
    .update(random + path + body)
    .digest("hex");
  const auth = `apiKey:${apiKey}&randomKey:${random}&signature:${signature}`;
  return `IYZWSv2 ${Buffer.from(auth).toString("base64")}`;
}

/** Response signature: HMAC-SHA256 over the values joined with ":", hex. */
export function iyzicoSignature(
  values: readonly (string | number)[],
  secretKey: string,
) {
  return createHmac("sha256", secretKey)
    .update(values.map((value) => String(value)).join(":"))
    .digest("hex");
}

export function sameSignature(expected: string, received: unknown) {
  if (typeof received !== "string") {
    return false;
  }
  const left = Buffer.from(expected);
  const right = Buffer.from(received.toLowerCase());
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Fields of a Checkout Form result, signed in this order by iyzico. */
export type CheckoutFormResult = {
  status?: unknown;
  paymentStatus?: unknown;
  paymentId?: unknown;
  currency?: unknown;
  basketId?: unknown;
  conversationId?: unknown;
  paidPrice?: unknown;
  price?: unknown;
  token?: unknown;
  signature?: unknown;
  fraudStatus?: unknown;
};

function signable(value: unknown): value is string | number {
  return typeof value === "string" || typeof value === "number";
}

export function checkoutResultSigned(
  result: CheckoutFormResult,
  secretKey: string,
) {
  const values = [
    result.paymentStatus,
    result.paymentId,
    result.currency,
    result.basketId,
    result.conversationId,
    result.paidPrice,
    result.price,
    result.token,
  ];
  if (!values.every(signable)) {
    return false;
  }
  return sameSignature(iyzicoSignature(values, secretKey), result.signature);
}

/** Kuruş to iyzico's price format: "750.0", "12.5", "0.99". */
export function iyzicoPrice(kurus: number) {
  if (!Number.isInteger(kurus) || kurus < 0) {
    throw new Error("Geçersiz tutar.");
  }
  const whole = Math.floor(kurus / 100);
  const frac = String(kurus % 100)
    .padStart(2, "0")
    .replace(/0$/, "");
  return `${whole}.${frac || "0"}`;
}

/** iyzico price (string or number) to kuruş; NaN when unreadable. */
export function priceToKurus(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") {
    return Number.NaN;
  }
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : Number.NaN;
}

export type BasketLine = { id: string; name: string; kurus: number };

/**
 * Basket lines whose prices add up exactly to the charged total. The order
 * discount is spread over product lines in proportion to their totals
 * (shipping is not discounted); lines that end at zero are left out, since
 * iyzico rejects zero-priced items.
 */
export function basketForTotal(
  products: readonly BasketLine[],
  shippingKurus: number,
  totalKurus: number,
): BasketLine[] {
  const productSum = products.reduce((sum, line) => sum + line.kurus, 0);
  const discount = productSum + shippingKurus - totalKurus;
  if (discount < 0 || discount > productSum || totalKurus <= 0) {
    throw new Error("Sepet tutarı siparişle uyuşmuyor.");
  }

  let left = discount;
  const priced = products.map((line, index) => {
    const share =
      index === products.length - 1
        ? left
        : Math.min(left, Math.floor((discount * line.kurus) / productSum));
    left -= share;
    return { ...line, kurus: line.kurus - share };
  });
  // Rounding leftovers can push the last line below zero; move the excess.
  for (let index = priced.length - 1; index > 0; index -= 1) {
    if (priced[index].kurus < 0) {
      priced[index - 1].kurus += priced[index].kurus;
      priced[index].kurus = 0;
    }
  }

  const lines = [
    ...priced,
    ...(shippingKurus > 0
      ? [{ id: "kargo", name: "Kargo", kurus: shippingKurus }]
      : []),
  ].filter((line) => line.kurus > 0);
  const sum = lines.reduce((total, line) => total + line.kurus, 0);
  if (sum !== totalKurus || lines.some((line) => line.kurus < 0)) {
    throw new Error("Sepet tutarı siparişle uyuşmuyor.");
  }
  return lines;
}

/**
 * iyzico's hosted page, e.g. `https://cpp.iyzipay.com?token=…` (no slash
 * before the query), on iyzipay.com or one of its subdomains, over https.
 */
export function isIyzicoPageUrl(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "iyzipay.com" || url.hostname.endsWith(".iyzipay.com"))
    );
  } catch {
    return false;
  }
}
