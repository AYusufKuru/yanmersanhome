import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { formatPersonName, formatPrice } from "@/lib/format";
import { getSellerProfile } from "@/lib/legal-identity";
import { mailConfigured, sendMail } from "@/lib/mail";
import { activeProvider, localPreview } from "@/lib/payments/providers";
import { absoluteUrl } from "@/lib/site";

type MailKind = "paid" | "shipped" | "delivered" | "cancelled" | "refunded";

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

function customerMail(
  kind: MailKind,
  order: MailOrder,
  brand: string,
  /** The store's own note on a status change, shown on the order page too. */
  note?: string,
) {
  const link = absoluteUrl(`/siparis/${order.lookupToken}`);
  const testNote =
    activeProvider() === "mock" && !localPreview()
      ? [
          "",
          "Not: Mağaza şu an test ödemesiyle çalışıyor; kartınızdan para çekilmez.",
        ]
      : [];
  if (kind === "paid") {
    // The one "order received" mail: an order counts once it is paid.
    return {
      subject: `${order.number} numaralı siparişiniz alındı`,
      text: [
        `Merhaba ${formatPersonName(order.fullName)},`,
        "",
        `${order.number} numaralı siparişinizi aldık ve ödemeniz onaylandı. Siparişinizi hazırlamaya başlıyoruz.`,
        "",
        ...summary(order),
        "",
        `Sipariş durumu: ${link}`,
        `Ön bilgilendirme ve mesafeli satış sözleşmesi: ${absoluteUrl("/mesafeli-satis")}`,
        `Teslimat ve iade koşulları: ${absoluteUrl("/teslimat-iade")}`,
        ...testNote,
        "",
        brand,
      ].join("\n"),
    };
  }
  const noteLines = note ? ["", `Not: ${note}`] : [];
  if (kind === "delivered") {
    return {
      subject: `${order.number} numaralı siparişiniz teslim edildi`,
      text: [
        `Merhaba ${formatPersonName(order.fullName)},`,
        "",
        `${order.number} numaralı siparişiniz teslim edildi. Bizi tercih ettiğiniz için teşekkür ederiz.`,
        ...noteLines,
        "",
        `Sipariş durumu: ${link}`,
        `İade ve cayma hakkı: ${absoluteUrl("/teslimat-iade")}`,
        "",
        brand,
      ].join("\n"),
    };
  }
  if (kind === "cancelled") {
    return {
      subject: `${order.number} numaralı siparişiniz iptal edildi`,
      text: [
        `Merhaba ${formatPersonName(order.fullName)},`,
        "",
        `${order.number} numaralı siparişiniz iptal edildi. Ödeme alınmışsa tutar kartınıza iade edilir.`,
        ...noteLines,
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
  if (kind === "refunded") {
    return {
      subject: `${order.number} numaralı siparişinizin iadesi yapıldı`,
      text: [
        `Merhaba ${formatPersonName(order.fullName)},`,
        "",
        `${order.number} numaralı siparişinizin iadesi yapıldı (${lira(order.total)}). Tutarın kartınıza yansıma süresi bankanıza bağlıdır.`,
        ...noteLines,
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
      `Merhaba ${formatPersonName(order.fullName)},`,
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
 * Mails the buyer about an order step and, for paid (new) orders, tells the
 * store. Never throws: a mail problem must not undo the order change.
 */
export async function sendOrderMail(
  where: Prisma.OrderWhereUniqueInput,
  kind: MailKind,
  note?: string,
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
    const mail = customerMail(kind, order, profile.brand, note);
    await sendMail({ to: order.email, ...mail }).catch(() => {
      console.error("Sipariş e-postası gönderilemedi.");
    });
    if (kind === "paid") {
      await sendMail({
        to: profile.email,
        subject: `Yeni sipariş: ${order.number}`,
        text: [
          `${order.number} numaralı yeni sipariş geldi, ödemesi alındı; hazırlanabilir.`,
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
