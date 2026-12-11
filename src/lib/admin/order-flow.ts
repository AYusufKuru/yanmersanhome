import type { OrderStatus } from "@/generated/prisma/client";

const forward: OrderStatus[] = [
  "PENDING",
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
];

export function canSetStatus(from: OrderStatus, to: OrderStatus) {
  if (from === to) {
    return true;
  }
  if (from === "CANCELLED" || from === "REFUNDED") {
    return false;
  }
  if (to === "CANCELLED") {
    return from === "PENDING" || from === "PAID" || from === "PREPARING";
  }
  if (to === "REFUNDED") {
    return from !== "PENDING";
  }
  return forward.indexOf(to) > forward.indexOf(from);
}

// Stock is held only while an order is on the paid track (PAID onwards).
const holdsStock: OrderStatus[] = ["PAID", "PREPARING", "SHIPPED", "DELIVERED"];

/** Leaving PENDING for the paid track takes stock (e.g. admin marks paid). */
export function takesStock(from: OrderStatus, to: OrderStatus) {
  return from === "PENDING" && holdsStock.includes(to);
}

/** Cancelling or refunding an order that held stock gives it back. */
export function restoresStock(from: OrderStatus, to: OrderStatus) {
  return holdsStock.includes(from) && (to === "CANCELLED" || to === "REFUNDED");
}

/** How long a started card session may still come back with a result. */
export const openPaymentWindowMs = 60 * 60 * 1000;

export type DeletableOrder = {
  status: OrderStatus;
  payment: {
    status: "PENDING" | "SUCCEEDED" | "FAILED";
    providerRef: string | null;
    updatedAt: Date;
  } | null;
  /** Statuses from the order's history. */
  history: OrderStatus[];
};

/**
 * Only orders that never became a sale may be deleted: no money taken, never
 * paid, prepared or shipped (even by hand), and no card session that could
 * still report a charge. Sales stay as records; they are cancelled or
 * refunded instead.
 */
export function deleteBlocker(order: DeletableOrder, now = new Date()) {
  if (order.payment?.status === "SUCCEEDED") {
    return "Ödemesi alınmış sipariş silinemez; iptal veya iade edin.";
  }
  if (order.status !== "PENDING" && order.status !== "CANCELLED") {
    return "Yalnızca ödenmemiş veya iptal edilmiş sipariş silinebilir.";
  }
  if (order.history.some((status) => holdsStock.includes(status))) {
    return "Bu sipariş daha önce ödenmiş ya da hazırlanmış; kayıt olarak kalmalı.";
  }
  if (
    order.payment?.status === "PENDING" &&
    order.payment.providerRef &&
    now.getTime() - order.payment.updatedAt.getTime() < openPaymentWindowMs
  ) {
    return "Müşterinin ödeme işlemi henüz sürüyor olabilir. Bir saat sonra yeniden deneyin.";
  }
  return null;
}
