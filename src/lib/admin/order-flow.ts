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
