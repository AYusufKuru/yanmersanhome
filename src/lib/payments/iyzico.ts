import "server-only";

import { randomBytes } from "node:crypto";
import {
  basketForTotal,
  checkoutResultSigned,
  iyzicoAuthorization,
  iyzicoPrice,
  isIyzicoPageUrl,
  priceToKurus,
  type BasketLine,
  type CheckoutFormResult,
} from "@/lib/payments/iyzico-sign";

const baseUrl = "https://api.iyzipay.com";
const initializePath = "/payment/iyzipos/checkoutform/initialize/auth/ecom";
const retrievePath = "/payment/iyzipos/checkoutform/auth/ecom/detail";

function keys() {
  const apiKey = process.env.IYZICO_API_KEY;
  const secretKey = process.env.IYZICO_SECRET_KEY;
  if (!apiKey || !secretKey) {
    throw new Error("iyzico anahtarı tanımlı değil.");
  }
  return { apiKey, secretKey };
}

async function call(path: string, payload: object) {
  const { apiKey, secretKey } = keys();
  const body = JSON.stringify(payload);
  const random = randomBytes(8).toString("hex");
  const response = await fetch(baseUrl + path, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: iyzicoAuthorization(apiKey, secretKey, path, body, random),
      "x-iyzi-rnd": random,
    },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const json: unknown = await response.json().catch(() => null);
  if (!json || typeof json !== "object") {
    throw new Error(`iyzico yanıtı okunamadı (${response.status}).`);
  }
  return json as Record<string, unknown>;
}

export type CheckoutOrder = {
  id: string;
  userId: string | null;
  email: string;
  fullName: string;
  phone: string;
  city: string;
  addressLine: string;
  postalCode: string | null;
  /** Separate billing address, or null when it is the delivery address. */
  billing: {
    name: string;
    city: string;
    addressLine: string;
    postalCode: string | null;
  } | null;
  totalKurus: number;
  shippingKurus: number;
  lines: BasketLine[];
};

function safeMessage(value: unknown) {
  if (typeof value !== "string") {
    return "";
  }
  return value
    .replace(/[^\s@]+@[^\s@]+/g, "[e-posta]")
    .replace(/\d[\d\s-]{5,}\d/g, "[sayı]")
    .slice(0, 300);
}

function hostOf(value: string) {
  try {
    return new URL(value).hostname;
  } catch {
    return "geçersiz";
  }
}

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  const surname = parts.length > 1 ? parts.pop()! : parts[0];
  return { name: parts.join(" ") || surname, surname };
}

function gsm(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (/^90\d{10}$/.test(digits)) return `+${digits}`;
  if (/^0\d{10}$/.test(digits)) return `+9${digits}`;
  if (/^\d{10}$/.test(digits)) return `+90${digits}`;
  return undefined;
}

/**
 * Opens an iyzico Checkout Form for the order. The order id is both the
 * conversation and basket id, so the signed result can be tied back to it.
 */
export async function startCheckoutForm(
  order: CheckoutOrder,
  buyerIp: string,
  callbackUrl: string,
): Promise<{ paymentPageUrl: string } | { error: string }> {
  const basket = basketForTotal(
    order.lines,
    order.shippingKurus,
    order.totalKurus,
  );
  const total = iyzicoPrice(order.totalKurus);
  const { name, surname } = splitName(order.fullName);
  const address = {
    contactName: order.fullName,
    city: order.city,
    country: "Turkey",
    address: order.addressLine,
    ...(order.postalCode ? { zipCode: order.postalCode } : {}),
  };

  const result = await call(initializePath, {
    locale: "tr",
    conversationId: order.id,
    price: total,
    paidPrice: total,
    currency: "TRY",
    basketId: order.id,
    paymentGroup: "PRODUCT",
    callbackUrl,
    enabledInstallments: [1],
    buyer: {
      id: order.userId ?? `misafir-${order.id}`,
      name,
      surname,
      email: order.email,
      ...(gsm(order.phone) ? { gsmNumber: gsm(order.phone) } : {}),
      // T.C. kimlik no is not collected; iyzico accepts this placeholder.
      identityNumber: "11111111111",
      registrationAddress: order.addressLine,
      city: order.city,
      country: "Turkey",
      ...(order.postalCode ? { zipCode: order.postalCode } : {}),
      ip: buyerIp,
    },
    shippingAddress: address,
    billingAddress: order.billing
      ? {
          contactName: order.billing.name,
          city: order.billing.city,
          country: "Turkey",
          address: order.billing.addressLine,
          ...(order.billing.postalCode
            ? { zipCode: order.billing.postalCode }
            : {}),
        }
      : address,
    basketItems: basket.map((line) => ({
      id: line.id,
      name: line.name.slice(0, 200),
      category1: line.id === "kargo" ? "Kargo" : "Ev",
      itemType: "PHYSICAL",
      price: iyzicoPrice(line.kurus),
    })),
  });

  const url = result.paymentPageUrl;
  if (result.status !== "success" || !isIyzicoPageUrl(url)) {
    // Status, code and iyzico's own message, never the request. Long digit
    // runs and e-mail addresses are masked in case the message echoes data.
    console.error(
      "iyzico ödeme formu açılamadı.",
      String(result.status),
      String(result.errorCode),
      safeMessage(result.errorMessage),
      typeof url === "string" ? `url-host:${hostOf(url)}` : "url-yok",
    );
    return {
      error: "Ödeme sayfası şu an açılamadı. Biraz sonra yeniden deneyin.",
    };
  }
  return { paymentPageUrl: url };
}

export type VerifiedResult =
  | { ok: false; reason: string }
  | {
      ok: true;
      orderId: string;
      paid: boolean;
      /** iyzico fraud check: 1 approved, 0 under review, -1 rejected. */
      fraudApproved: boolean;
      paidKurus: number;
      paymentId: string;
    };

/**
 * Asks iyzico for the outcome of a Checkout Form token and checks iyzico's
 * signature on it. Only a signed SUCCESS for the same basket counts as paid.
 */
export async function retrieveCheckoutForm(
  token: string,
  orderId: string,
): Promise<VerifiedResult> {
  const result = (await call(retrievePath, {
    locale: "tr",
    conversationId: orderId,
    token,
  })) as CheckoutFormResult & Record<string, unknown>;

  if (result.status !== "success") {
    console.error("iyzico sonucu alınamadı.", String(result.errorCode));
    return { ok: false, reason: "iyzico sonucu alınamadı." };
  }
  if (!checkoutResultSigned(result, keys().secretKey)) {
    console.error("iyzico imzası doğrulanamadı.");
    return { ok: false, reason: "iyzico imzası doğrulanamadı." };
  }
  if (
    result.basketId !== orderId ||
    result.conversationId !== orderId ||
    result.token !== token ||
    result.currency !== "TRY"
  ) {
    return { ok: false, reason: "iyzico sonucu bu siparişe ait değil." };
  }
  return {
    ok: true,
    orderId,
    paid: result.paymentStatus === "SUCCESS",
    fraudApproved: Number(result.fraudStatus) === 1,
    paidKurus: priceToKurus(result.paidPrice),
    paymentId: String(result.paymentId),
  };
}
