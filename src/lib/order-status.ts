const paymentWords = {
  PENDING: "bekleniyor",
  SUCCEEDED: "alındı",
  FAILED: "başarısız",
} as const;

/** "Test ödemesi alındı" for mock payments, "Ödeme alındı" for real ones. */
export function paymentStatusLabel(
  status: keyof typeof paymentWords,
  provider: string | null | undefined,
) {
  return `${provider === "mock" ? "Test ödemesi" : "Ödeme"} ${paymentWords[status]}`;
}

export const orderStatusLabel = {
  PENDING: "Ödeme bekleniyor",
  PAID: "Ödeme alındı",
  PREPARING: "Hazırlanıyor",
  SHIPPED: "Kargoya verildi",
  DELIVERED: "Teslim edildi",
  CANCELLED: "İptal edildi",
  REFUNDED: "İade tamamlandı",
} as const;

/** Customer-facing status: a mock-settled order is a test payment, not a sale. */
export function customerStatusLabel(
  status: keyof typeof orderStatusLabel,
  provider: string | null | undefined,
) {
  return status === "PAID" && provider === "mock"
    ? "Test ödemesi alındı"
    : orderStatusLabel[status];
}
