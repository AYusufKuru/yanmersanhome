import "server-only";

import { prisma } from "@/lib/db";

/** Orders that count as a real purchase (paid, not cancelled or refunded). */
export const purchasedStatuses = [
  "PAID",
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
] as const;

export async function hasBought(userId: string, productId: string) {
  const line = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: { userId, status: { in: [...purchasedStatuses] } },
    },
    select: { id: true },
  });
  return line !== null;
}
