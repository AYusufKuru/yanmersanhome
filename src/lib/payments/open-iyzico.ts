import "server-only";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/db";
import { amountToKurus } from "@/lib/payments/amount";
import { startCheckoutForm } from "@/lib/payments/iyzico";
import { iyzicoCallbackUrl } from "@/lib/payments/iyzico-callback";
import { activeProvider, iyzicoCharge } from "@/lib/payments/providers";

async function buyerIp() {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || list.get("x-real-ip") || "127.0.0.1";
}

/**
 * Starts iyzico's Checkout Form for a pending order. Returns the hosted page
 * URL, or the order's own payment page when the order no longer needs paying.
 */
export async function openIyzicoCheckout(
  token: string,
): Promise<{ url: string } | { error: string }> {
  if (activeProvider() !== "iyzico" || !iyzicoCharge().ok) {
    return { error: "Online ödeme şu an kapalı." };
  }

  const order = await prisma.order.findUnique({
    where: { lookupToken: token },
    select: {
      id: true,
      userId: true,
      email: true,
      fullName: true,
      phone: true,
      city: true,
      addressLine: true,
      billingName: true,
      billingCity: true,
      billingDistrict: true,
      billingAddressLine: true,
      billingPostalCode: true,
      postalCode: true,
      status: true,
      shippingFee: true,
      total: true,
      items: {
        select: {
          id: true,
          productId: true,
          productName: true,
          sizeLabel: true,
          quantity: true,
          lineTotal: true,
          product: { select: { status: true, stock: true } },
        },
      },
      payment: {
        select: {
          status: true,
          provider: true,
          amount: true,
          providerRef: true,
        },
      },
    },
  });
  if (!order?.payment) {
    return { error: "Sipariş bulunamadı." };
  }
  if (order.status !== "PENDING" || order.payment.status === "SUCCEEDED") {
    return { url: `/siparis/${token}/odeme` };
  }
  // A charge held by iyzico's fraud review: do not take a second payment.
  if (
    order.payment.provider === "iyzico" &&
    order.payment.status === "PENDING" &&
    order.payment.providerRef
  ) {
    return { url: `/siparis/${token}/odeme` };
  }
  // Stock is taken only on payment; refuse to charge for goods already gone.
  const short = order.items.some(
    (item) =>
      !item.product ||
      item.product.status !== "ACTIVE" ||
      item.product.stock < item.quantity,
  );
  if (short) {
    return {
      error:
        "Siparişteki bir parça satışta değil ya da stoğu yetmiyor. Ödeme alınmadı.",
    };
  }

  let started: Awaited<ReturnType<typeof startCheckoutForm>>;
  try {
    // Orders saved while the test provider was active are paid via iyzico now.
    if (order.payment.provider !== "iyzico") {
      await prisma.payment.updateMany({
        where: { orderId: order.id, status: { not: "SUCCEEDED" } },
        data: { provider: "iyzico" },
      });
    }
    started = await startCheckoutForm(
      {
        id: order.id,
        userId: order.userId,
        email: order.email,
        fullName: order.fullName,
        phone: order.phone,
        city: order.city,
        addressLine: order.addressLine,
        billing: order.billingAddressLine
          ? {
              name: order.billingName ?? order.fullName,
              city: order.billingCity ?? order.city,
              addressLine: `${order.billingAddressLine}, ${order.billingDistrict ?? ""}`,
              postalCode: order.billingPostalCode,
            }
          : null,
        postalCode: order.postalCode,
        totalKurus: amountToKurus(order.payment.amount),
        shippingKurus: amountToKurus(order.shippingFee),
        lines: order.items.map((item) => ({
          id: item.id,
          name: item.sizeLabel
            ? `${item.productName} · ${item.sizeLabel}`
            : item.productName,
          kurus: amountToKurus(item.lineTotal),
        })),
      },
      await buyerIp(),
      iyzicoCallbackUrl(order.id),
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error(
      "iyzico ödemesi başlatılamadı.",
      error instanceof Error ? error.name : typeof error,
    );
    return {
      error: "Ödeme sayfası şu an açılamadı. Biraz sonra yeniden deneyin.",
    };
  }
  if ("error" in started) {
    return { error: started.error };
  }
  return { url: started.paymentPageUrl };
}
