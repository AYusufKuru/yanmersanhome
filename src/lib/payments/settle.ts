import "server-only";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { prisma } from "@/lib/db";
import { takeOrderStock } from "@/lib/order-stock";
import { amountToKurus, canonicalAmount } from "@/lib/payments/amount";
import type { VerifiedResult } from "@/lib/payments/iyzico";
import { sendOrderMail } from "@/lib/order-mail";
import { activeProvider, localPreview } from "@/lib/payments/providers";
import { verifyPayment, type PaymentPayload } from "@/lib/payments/signature";

export { canonicalAmount };

export class PaymentError extends Error {}

type CartClient = Pick<typeof prisma, "order" | "cartItem" | "cart">;

/**
 * Once an order is paid, takes its lines out of the cart it came from (and
 * the cart's coupon). Lines added to the cart since stay. Before payment the
 * cart is never touched, so a failed payment keeps it as it was.
 */
async function emptyOrderCart(tx: CartClient, orderId: string) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      cartId: true,
      items: { select: { productId: true, sizeLabel: true } },
    },
  });
  if (!order?.cartId) {
    return;
  }
  const lines = order.items.flatMap((item) =>
    item.productId
      ? [{ productId: item.productId, sizeLabel: item.sizeLabel }]
      : [],
  );
  if (lines.length > 0) {
    await tx.cartItem.deleteMany({
      where: { cartId: order.cartId, OR: lines },
    });
  }
  await tx.cart.updateMany({
    where: { id: order.cartId },
    data: { couponId: null },
  });
}

class StockShort extends Error {}

export type MockCallback = PaymentPayload & {
  provider: "mock";
  status: "SUCCEEDED" | "FAILED";
  signature: string;
};

type Confirmed = {
  orderId: string;
  provider: "mock" | "iyzico";
  status: "SUCCEEDED" | "FAILED";
  amountKurus: number;
  providerRef: string;
  paidNote: string;
  failedNote: string;
};

/**
 * Applies a provider-confirmed outcome once. The order becomes PAID and its
 * stock is taken in the same transaction; a repeat is reported as "already".
 */
async function applyOutcome(confirmed: Confirmed) {
  const outcome = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { orderId: confirmed.orderId },
      select: {
        id: true,
        status: true,
        amount: true,
        provider: true,
        order: { select: { id: true, status: true } },
      },
    });
    if (!payment || payment.provider !== confirmed.provider) {
      throw new PaymentError("Ödeme kaydı bulunamadı.");
    }
    if (amountToKurus(payment.amount) !== confirmed.amountKurus) {
      throw new PaymentError("Tutar siparişle uyuşmuyor.");
    }
    if (payment.status === "SUCCEEDED") {
      return "already" as const;
    }
    if (payment.order.status !== "PENDING") {
      throw new PaymentError("Bu sipariş için ödeme alınamaz.");
    }

    if (confirmed.status === "FAILED") {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED", providerRef: confirmed.providerRef },
      });
      await tx.orderEvent.create({
        data: {
          orderId: payment.order.id,
          status: "PENDING",
          note: confirmed.failedNote,
        },
      });
      return "failed" as const;
    }

    const moved = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "SUCCEEDED" } },
      data: { status: "SUCCEEDED", providerRef: confirmed.providerRef },
    });
    if (moved.count !== 1) {
      return "already" as const;
    }

    const paid = await tx.order.updateMany({
      where: { id: payment.order.id, status: "PENDING" },
      data: { status: "PAID" },
    });
    if (paid.count !== 1) {
      throw new PaymentError("Bu sipariş için ödeme alınamaz.");
    }

    // Stock is taken only when the order becomes PAID. If any line is short,
    // the whole transaction rolls back and the order stays PENDING.
    if (!(await takeOrderStock(tx, payment.order.id))) {
      throw new StockShort();
    }
    await emptyOrderCart(tx, payment.order.id);

    await tx.orderEvent.create({
      data: {
        orderId: payment.order.id,
        status: "PAID",
        note: confirmed.paidNote,
      },
    });
    return "paid" as const;
  });

  revalidatePath("/", "layout");
  if (outcome === "paid") {
    after(() => sendOrderMail({ id: confirmed.orderId }, "paid"));
  }
  return outcome;
}

export async function settlePayment(body: MockCallback) {
  if (body.provider !== "mock" || !verifyPayment(body, body.signature)) {
    throw new PaymentError("Ödeme imzası doğrulanamadı.");
  }
  // Once a live provider is selected, test payments can never mark an order
  // PAID, not even orders created while mock was active.
  if (activeProvider() !== "mock") {
    throw new PaymentError("Test ödemesi kapalı. Sipariş ödenmedi.");
  }
  try {
    return await applyOutcome({
      orderId: body.orderId,
      provider: "mock",
      status: body.status,
      amountKurus: amountToKurus(body.amount),
      providerRef: body.providerRef,
      paidNote: "Test ödemesi kaydedildi. Para çekilmedi.",
      failedNote: "Test ödemesi başarısız. Para çekilmedi.",
    });
  } catch (error) {
    if (error instanceof StockShort) {
      throw new PaymentError(
        "Siparişteki bir parça satışta değil ya da stoğu yetmiyor. Ödeme alınmadı.",
      );
    }
    throw error;
  }
}

/**
 * Local preview only: marks a fresh order paid as a test payment, standing in
 * for the iyzico card step. No money moves; the note says so.
 */
export async function settleLocalPreview(orderId: string) {
  if (!localPreview()) {
    throw new PaymentError("Yerel önizleme kapalı.");
  }
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    select: { amount: true, provider: true },
  });
  if (!payment || payment.provider !== "mock") {
    throw new PaymentError("Bu siparişte test ödemesi yok.");
  }
  try {
    return await applyOutcome({
      orderId,
      provider: "mock",
      status: "SUCCEEDED",
      amountKurus: amountToKurus(payment.amount),
      providerRef: `mock_${randomBytes(8).toString("hex")}`,
      paidNote: "Ödeme alındı (yerel test, para çekilmedi).",
      failedNote: "Test ödemesi başarısız. Para çekilmedi.",
    });
  } catch (error) {
    if (error instanceof StockShort) {
      throw new PaymentError(
        "Siparişteki bir parça satışta değil ya da stoğu yetmiyor. Ödeme alınmadı.",
      );
    }
    throw error;
  }
}

export type IyzicoOutcome = "paid" | "already" | "failed" | "review" | "stock";

/** Settles a signed, order-matched iyzico Checkout Form result. */
export async function settleIyzico(
  result: Extract<VerifiedResult, { ok: true }>,
): Promise<IyzicoOutcome> {
  if (activeProvider() !== "iyzico") {
    throw new PaymentError("iyzico etkin değil.");
  }
  const paidNote = `iyzico ödemesi alındı (ödeme no ${result.paymentId}).`;

  if (result.paid && !result.fraudApproved) {
    // Charged but held by iyzico's fraud check: no sale until it clears. The
    // payment ref marks it "under review" so the buyer is not asked again.
    await prisma.$transaction([
      prisma.payment.updateMany({
        where: {
          orderId: result.orderId,
          provider: "iyzico",
          status: "PENDING",
        },
        data: { providerRef: result.paymentId },
      }),
      prisma.orderEvent.create({
        data: {
          orderId: result.orderId,
          status: "PENDING",
          note: `iyzico ödemesi incelemede (ödeme no ${result.paymentId}). iyzico panelinden onaylanınca sipariş elle ödendi yapılmalı.`,
        },
      }),
    ]);
    return "review";
  }

  try {
    return await applyOutcome({
      orderId: result.orderId,
      provider: "iyzico",
      status: result.paid ? "SUCCEEDED" : "FAILED",
      amountKurus: result.paid
        ? result.paidKurus
        : await currentAmount(result.orderId),
      providerRef: result.paymentId,
      paidNote,
      failedNote: "iyzico ödemesi başarısız. Para çekilmedi.",
    });
  } catch (error) {
    if (!(error instanceof StockShort)) {
      throw error;
    }
    // Money was taken but the goods are gone: keep the order PENDING without
    // touching stock, record the charge and flag it for a refund.
    await prisma.$transaction([
      prisma.payment.update({
        where: { orderId: result.orderId },
        data: { status: "SUCCEEDED", providerRef: result.paymentId },
      }),
      prisma.orderEvent.create({
        data: {
          orderId: result.orderId,
          status: "PENDING",
          note: `${paidNote} Stok yetmediği için sipariş onaylanmadı; tutar iyzico panelinden iade edilmeli.`,
        },
      }),
    ]);
    revalidatePath("/", "layout");
    return "stock";
  }
}

async function currentAmount(orderId: string) {
  const payment = await prisma.payment.findUnique({
    where: { orderId },
    select: { amount: true },
  });
  return payment ? amountToKurus(payment.amount) : -1;
}
