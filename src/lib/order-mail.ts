import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { getSellerProfile } from "@/lib/legal-identity";
import { mailConfigured, sendMail } from "@/lib/mail";
import { activeProvider } from "@/lib/payments/providers";
import { absoluteUrl } from "@/lib/site";

type MailKind = "placed" | "paid" | "shipped";

function lira(value: { toString(): string }) {
  return formatPrice(Number(value.toString()));
}

async function loadOrder(where: Prisma.OrderWhereUniqueInput) {
  return prisma.order.findUnique({
    where,
    select: {
      number: true,
      lookupToken: true,
      email: true,
      fullName: true,
      city: true,
      district: true,
      subtotal: true,
      discount: true,
      shippingFee: true,
      total: true,
      items: {
        select: {
          productName: true,
          sizeLabel: true,
          quantity: true,
          lineTotal: true,
        },
      },
      shipment: { select: { carrier: true, trackingNumber: true } },
    },
  });
}

type MailOrder = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

function summary(order: MailOrder) {
  const lines = order.items.map(
    (item) =>
      `- ${item.productName}${item.sizeLabel ? ` (${item.sizeLabel})` : ""} × ${item.quantity}: ${lira(item.lineTotal)}`,
  );
  const discount = Number(order.discount.toString());
  return [
    ...lines,
    "",
    `Ara toplam: ${lira(order.subtotal)}`,
    ...(discount > 0 ? [`İndirim: -${lira(order.discount)}`] : []),
    `Kargo: ${lira(order.shippingFee)}`,
    `Toplam: ${lira(order.total)}`,
  ];
}

function customerMail(kind: MailKind, order: MailOrder, brand: string) {
  const link = absoluteUrl(`/siparis/${order.lookupToken}`);
  const testNote =
    activeProvider() === "mock"
      ? [
          "",
          "Not: Mağaza şu an test ödemesiyle çalışıyor; kartınızdan para çekilmez.",
        ]
      : [];
  if (kind === "placed") {
    return {
      subject: `${order.number} numaralı siparişiniz alındı`,
      text: [
        `Merhaba ${order.fullName},`,
        "",
        `${order.number} numaralı siparişinizi aldık. Ödeme tamamlanınca hazırlamaya başlayacağız.`,
        "",
        ...summary(order),
        "",
        `Siparişinizi ve ödeme adımını buradan izleyebilirsiniz: ${link}`,
        `Ön bilgilendirme ve mesafeli satış sözleşmesi: ${absoluteUrl("/mesafeli-satis")}`,
        `Teslimat ve iade koşulları: ${absoluteUrl("/teslimat-iade")}`,
        ...testNote,
        "",
        brand,
      ].join("\n"),
    };
  }
  if (kind === "paid") {
    return {
      subject: `${order.number} numaralı siparişinizin ödemesi alındı`,
      text: [
        `Merhaba ${order.fullName},`,
        "",
        `${order.number} numaralı siparişinizin ödemesi kaydedildi. Siparişinizi hazırlamaya başlıyoruz.`,
        "",
        ...summary(order),
        "",
        `Sipariş durumu: ${link}`,
        ...testNote,
        "",
        brand,
      ].join("\n"),
    };
  }
  return {
    subject: `${order.number} numaralı siparişiniz kargoya verildi`,
    text: [
      `Merhaba ${order.fullName},`,
      "",
      `${order.number} numaralı siparişiniz kargoya verildi.`,
      order.shipment
        ? `Kargo firması: ${order.shipment.carrier} · Takip numarası: ${order.shipment.trackingNumber}`
        : "",
      "",
      `Sipariş durumu: ${link}`,
      `İade ve cayma hakkı: ${absoluteUrl("/teslimat-iade")}`,
      "",
      brand,
    ].join("\n"),
  };
}

/**
 * Mails the buyer about an order step and, for new and paid orders, tells the
 * store. Never throws: a mail problem must not undo the order change.
 */
export async function sendOrderMail(
  where: Prisma.OrderWhereUniqueInput,
  kind: MailKind,
) {
  if (!mailConfigured()) {
    return;
  }
  try {
    const [order, profile] = await Promise.all([
      loadOrder(where),
      getSellerProfile(),
    ]);
    if (!order) {
      return;
    }
    const mail = customerMail(kind, order, profile.brand);
    await sendMail({ to: order.email, ...mail }).catch(() => {
      console.error("Sipariş e-postası gönderilemedi.");
    });
    if (kind !== "shipped") {
      await sendMail({
        to: profile.email,
        subject:
          kind === "placed"
            ? `Yeni sipariş: ${order.number}`
            : `Ödeme alındı: ${order.number}`,
        text: [
          kind === "placed"
            ? `${order.number} numaralı yeni sipariş geldi (ödeme bekliyor).`
            : `${order.number} numaralı siparişin ödemesi alındı; hazırlanabilir.`,
          `${order.district} / ${order.city}`,
          "",
          ...summary(order),
          "",
          absoluteUrl("/admin/siparisler"),
        ].join("\n"),
      }).catch(() => {
        console.error("Mağaza sipariş bildirimi gönderilemedi.");
      });
    }
  } catch {
    console.error("Sipariş e-postası hazırlanamadı.");
  }
}
