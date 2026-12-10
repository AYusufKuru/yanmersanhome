import { createHmac } from "node:crypto";
import { sameSignature } from "@/lib/payments/iyzico-sign";
import { seller } from "@/lib/seller";

export function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || seller.site;
}

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET tanımlı değil.");
  }
  return value;
}

function callbackSignature(orderId: string) {
  return createHmac("sha256", secret())
    .update(`iyzico-callback|${orderId}`)
    .digest("hex");
}

/** Callback URL tied to one order; `s` proves we issued it. */
export function iyzicoCallbackUrl(orderId: string) {
  const url = new URL("/api/payments/iyzico/callback", siteUrl());
  url.searchParams.set("o", orderId);
  url.searchParams.set("s", callbackSignature(orderId));
  return url.toString();
}

export function callbackIssued(orderId: string, signature: unknown) {
  return sameSignature(callbackSignature(orderId), signature);
}
