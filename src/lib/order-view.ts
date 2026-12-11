import { formatDate, formatPrice, formatSize } from "@/lib/format";
import { customerStatusLabel, orderStatusLabel } from "@/lib/order-status";
import { shownProvider } from "@/lib/payments/providers";

type Money = { toString(): string };

type PresentableOrder = {
  number: string;
  status: keyof typeof orderStatusLabel;
  createdAt: Date;
  subtotal: Money;
  discount: Money;
  shippingFee: Money;
  total: Money;
  couponCode: string | null;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  addressLine: string;
  postalCode: string | null;
  billingName?: string | null;
  billingCity?: string | null;
  billingDistrict?: string | null;
  billingAddressLine?: string | null;
  billingPostalCode?: string | null;
  note: string | null;
  giftNote: string | null;
  invoiceType: "INDIVIDUAL" | "COMPANY";
  companyName: string | null;
  taxNumber: string | null;
  taxOffice: string | null;
  items: {
    id: string;
    productName: string;
    sizeLabel: string;
    quantity: number;
    lineTotal: Money;
  }[];
  events: {
    id: string;
    status: keyof typeof orderStatusLabel;
    note: string | null;
    createdAt: Date;
  }[];
  shipment: {
    carrier: string | null;
    trackingNumber: string | null;
  } | null;
  payment: { provider: string } | null;
};

function money(value: Money) {
  return formatPrice(Number(value.toString()));
}

export function orderLead(
  status: PresentableOrder["status"],
  paymentFailed: boolean,
  /** Payment went through the mock provider: no money moved. */
  test: boolean,
) {
  if (status === "PAID") {
    return test
      ? "Test ödemesi kaydedildi. Gerçek tahsilat yapılmadı."
      : "Ödeme alındı. Sipariş hazırlanmak üzere sıraya alındı.";
  }
  if (status === "PREPARING") {
    return "Sipariş hazırlanıyor.";
  }
  if (status === "SHIPPED") {
    return "Sipariş kargoya verildi.";
  }
  if (status === "DELIVERED") {
    return "Sipariş teslim edildi.";
  }
  if (status === "CANCELLED") {
    return "Sipariş iptal edildi.";
  }
  if (status === "REFUNDED") {
    return test
      ? "İade kaydı oluşturuldu. Test ödemesinde para iadesi yapılmaz."
      : "İade tamamlandı. Tutarın kartınıza yansıma süresi bankanıza bağlıdır.";
  }
  if (paymentFailed) {
    return test
      ? "Test ödemesi başarısız. Sipariş ödenmedi; yeniden deneyebilirsiniz."
      : "Ödeme alınamadı. Sipariş ödenmedi; yeniden deneyebilirsiniz.";
  }
  return test
    ? "Sipariş kaydedildi. Test ödemesi sonraki ekranda. Kart istenmez, para çekilmez."
    : "Sipariş kaydedildi. Ödeme sonraki ekranda.";
}

export function presentOrder(order: PresentableOrder) {
  const shipment = [order.shipment?.carrier, order.shipment?.trackingNumber]
    .filter((part) => part && part.trim())
    .join(" · ");

  return {
    number: order.number,
    statusLabel: customerStatusLabel(
      order.status,
      shownProvider(order.payment?.provider),
    ),
    createdLabel: formatDate(order.createdAt),
    lines: order.items.map((item) => ({
      id: item.id,
      name: item.sizeLabel
        ? `${item.productName} · ${formatSize(item.sizeLabel)}`
        : item.productName,
      quantity: item.quantity,
      total: money(item.lineTotal),
    })),
    subtotal: money(order.subtotal),
    discount: money(order.discount),
    shipping: money(order.shippingFee),
    total: money(order.total),
    couponCode: order.couponCode,
    fullName: order.fullName,
    phone: order.phone,
    email: order.email,
    address: `${order.addressLine}, ${order.district} / ${order.city}${
      order.postalCode ? ` ${order.postalCode}` : ""
    }`,
    billingAddress: billingAddressText(order),
    invoice:
      order.invoiceType === "COMPANY"
        ? `${order.companyName} · ${order.taxNumber} · ${order.taxOffice}`
        : "Bireysel fatura",
    note: order.note,
    giftNote: order.giftNote,
    events: order.events.map((event) => ({
      id: event.id,
      label: customerStatusLabel(
        event.status,
        shownProvider(order.payment?.provider),
      ),
      when: formatDate(event.createdAt),
      note: event.note,
    })),
    shipment: shipment || null,
  };
}

/** Billing address on one line, or null when it is the delivery address. */
export function billingAddressText(order: {
  billingName?: string | null;
  billingCity?: string | null;
  billingDistrict?: string | null;
  billingAddressLine?: string | null;
  billingPostalCode?: string | null;
}) {
  if (!order.billingAddressLine) {
    return null;
  }
  return `${order.billingName ?? ""} · ${order.billingAddressLine}, ${
    order.billingDistrict ?? ""
  } / ${order.billingCity ?? ""}${
    order.billingPostalCode ? ` ${order.billingPostalCode}` : ""
  }`;
}

export const orderReceiptSelect = {
  number: true,
  status: true,
  createdAt: true,
  subtotal: true,
  discount: true,
  shippingFee: true,
  total: true,
  couponCode: true,
  fullName: true,
  phone: true,
  email: true,
  city: true,
  district: true,
  addressLine: true,
  postalCode: true,
  billingName: true,
  billingCity: true,
  billingDistrict: true,
  billingAddressLine: true,
  billingPostalCode: true,
  note: true,
  giftNote: true,
  invoiceType: true,
  companyName: true,
  taxNumber: true,
  taxOffice: true,
  items: {
    select: {
      id: true,
      productName: true,
      sizeLabel: true,
      quantity: true,
      lineTotal: true,
    },
  },
  events: {
    orderBy: { createdAt: "asc" as const },
    select: { id: true, status: true, note: true, createdAt: true },
  },
  shipment: { select: { carrier: true, trackingNumber: true } },
  lookupToken: true,
  payment: { select: { status: true, provider: true } },
};
