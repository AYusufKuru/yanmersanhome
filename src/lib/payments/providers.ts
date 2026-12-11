export type PaymentProviderName = "mock" | "iyzico" | "paytr";

/**
 * The test provider runs only when asked for, or outside production. A
 * production deployment without PAYMENT_PROVIDER (e.g. a preview) fails
 * closed: it behaves like a live provider without keys and takes no orders,
 * instead of letting buyers mark their own orders paid.
 */
export function activeProvider(): PaymentProviderName {
  const value = process.env.PAYMENT_PROVIDER;
  if (value === "iyzico" || value === "paytr" || value === "mock") {
    return value;
  }
  return process.env.NODE_ENV === "production" ? "iyzico" : "mock";
}

/**
 * Local development with the test provider: every page reads exactly as the
 * live (iyzico) store, and checkout records a test payment instead of
 * opening iyzico, so the buyer lands on the order result at once. Never on
 * a production build, whatever PAYMENT_PROVIDER says.
 */
export function localPreview() {
  return activeProvider() === "mock" && process.env.NODE_ENV !== "production";
}

/** Provider name buyer-facing wording is written for. */
export function shownProvider(provider: string | null | undefined) {
  return provider === "mock" && localPreview() ? "iyzico" : provider;
}

export function iyzicoCharge() {
  const hasKey = Boolean(
    process.env.IYZICO_API_KEY && process.env.IYZICO_SECRET_KEY,
  );
  if (!hasKey) {
    return {
      ok: false as const,
      error: "iyzico anahtarı yok. Canlı çekim kapalı.",
    };
  }
  // Checkout Form + signed result check: lib/payments/iyzico.ts.
  return { ok: true as const, error: null };
}

export function paytrCharge() {
  const hasKey = Boolean(
    process.env.PAYTR_MERCHANT_ID &&
    process.env.PAYTR_MERCHANT_KEY &&
    process.env.PAYTR_MERCHANT_SALT,
  );
  if (!hasKey) {
    return {
      ok: false as const,
      error: "PayTR anahtarı yok. Canlı çekim kapalı.",
    };
  }
  return {
    ok: false as const,
    error: "PayTR imza doğrulaması bağlı değil. Canlı çekim kapalı.",
  };
}

export function liveChargeClosed() {
  const provider = activeProvider();
  if (provider === "iyzico") {
    return iyzicoCharge().error;
  }
  if (provider === "paytr") {
    return paytrCharge().error;
  }
  return null;
}
