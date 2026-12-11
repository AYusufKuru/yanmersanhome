"use server";

import { after } from "next/server";
import { sendOrderMail } from "@/lib/order-mail";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { OrderStatus } from "@/generated/prisma/client";
import {
  canSetStatus,
  deleteBlocker,
  restoresStock,
  takesStock,
} from "@/lib/admin/order-flow";
import { checkoutIssue, checkoutSchema } from "@/lib/checkout-schema";
import {
  orderIssue,
  orderStatusSchema,
  shipmentSchema,
} from "@/lib/admin/order-schema";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { restoreOrderStock, takeOrderStock } from "@/lib/order-stock";
import { orderStatusLabel } from "@/lib/order-status";

export type OrderActionState = { error?: string; saved?: number };

async function changeStatus(id: string, status: OrderStatus, note: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    select: { status: true, payment: { select: { status: true } } },
  });
  if (!order) {
    return { error: "Sipariş bulunamadı." };
  }
  if (!canSetStatus(order.status, status)) {
    return { error: "Bu durum değişikliği yapılamaz." };
  }
  if (order.status === status && !note) {
    return { error: "Bir durum seçin veya not yazın." };
  }
  if (status === "REFUNDED" && order.payment?.status !== "SUCCEEDED") {
    return { error: "Ödenmemiş sipariş iade edilmez. İptal edin." };
  }

  const eventNote =
    note ||
    (status === "REFUNDED"
      ? "İade kaydı oluşturuldu. Test ödemesinde para iadesi yapılmaz."
      : status === "CANCELLED"
        ? "Sipariş iptal edildi."
        : orderStatusLabel[status]);

  try {
    await prisma.$transaction(async (tx) => {
      const moved = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status },
      });
      if (moved.count !== 1) {
        throw new Error("stale");
      }
      if (takesStock(order.status, status)) {
        if (!(await takeOrderStock(tx, id))) {
          throw new Error("stock");
        }
      }
      if (restoresStock(order.status, status)) {
        await restoreOrderStock(tx, id);
      }
      await tx.orderEvent.create({
        data: { orderId: id, status, note: eventNote },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "stale") {
      return { error: "Sipariş durumu değişti. Sayfayı yenileyin." };
    }
    if (error instanceof Error && error.message === "stock") {
      return {
        error:
          "Siparişteki bir parça satışta değil ya da stoğu yetmiyor. Durum değişmedi.",
      };
    }
    throw error;
  }

  // Tell the buyer about the steps that change their order for them.
  const mailKind =
    status === order.status
      ? null
      : status === "DELIVERED"
        ? "delivered"
        : status === "CANCELLED"
          ? "cancelled"
          : status === "REFUNDED"
            ? "refunded"
            : null;
  if (mailKind) {
    after(() => sendOrderMail({ id }, mailKind, note || undefined));
  }

  revalidatePath("/admin/siparisler");
  revalidatePath("/", "layout");
  return null;
}

export async function updateOrderStatus(
  _state: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  await requireAdmin();
  const parsed = orderStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    note: formData.get("note"),
  });
  if (!parsed.success) {
    return { error: orderIssue(parsed.error) };
  }

  const failed = await changeStatus(
    parsed.data.id,
    parsed.data.status,
    parsed.data.note,
  );
  if (failed) {
    return failed;
  }
  redirect(`/admin/siparisler/${parsed.data.id}`);
}

export async function saveShipment(
  _state: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  await requireAdmin();
  const parsed = shipmentSchema.safeParse({
    id: formData.get("id"),
    carrier: formData.get("carrier"),
    trackingNumber: formData.get("trackingNumber"),
  });
  if (!parsed.success) {
    return { error: orderIssue(parsed.error) };
  }

  const order = await prisma.order.findUnique({
    where: { id: parsed.data.id },
    select: { status: true, shipment: { select: { shippedAt: true } } },
  });
  if (!order) {
    return { error: "Sipariş bulunamadı." };
  }
  if (order.status === "CANCELLED" || order.status === "REFUNDED") {
    return { error: "Kapanmış siparişe kargo yazılmaz." };
  }
  if (order.status === "PENDING") {
    return { error: "Ödeme bekleyen sipariş kargoya verilmez." };
  }

  const shipNow = order.status === "PAID" || order.status === "PREPARING";
  const nextStatus: OrderStatus = shipNow ? "SHIPPED" : order.status;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.shipment.upsert({
        where: { orderId: parsed.data.id },
        create: {
          orderId: parsed.data.id,
          carrier: parsed.data.carrier,
          trackingNumber: parsed.data.trackingNumber,
          shippedAt: new Date(),
        },
        update: {
          carrier: parsed.data.carrier,
          trackingNumber: parsed.data.trackingNumber,
          shippedAt: order.shipment?.shippedAt ?? new Date(),
        },
      });
      if (shipNow) {
        const moved = await tx.order.updateMany({
          where: { id: parsed.data.id, status: order.status },
          data: { status: "SHIPPED" },
        });
        if (moved.count !== 1) {
          throw new Error("stale");
        }
      }
      await tx.orderEvent.create({
        data: {
          orderId: parsed.data.id,
          status: nextStatus,
          note: shipNow
            ? `Kargoya verildi. ${parsed.data.carrier} · ${parsed.data.trackingNumber}`
            : `Kargo bilgisi güncellendi. ${parsed.data.carrier} · ${parsed.data.trackingNumber}`,
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "stale") {
      return { error: "Sipariş durumu değişti. Sayfayı yenileyin." };
    }
    throw error;
  }

  if (shipNow) {
    after(() => sendOrderMail({ id: parsed.data.id }, "shipped"));
  }
  revalidatePath("/admin/siparisler");
  revalidatePath("/", "layout");
  redirect(`/admin/siparisler/${parsed.data.id}`);
}

const detailLabels = {
  fullName: "ad soyad",
  phone: "telefon",
  email: "e-posta",
  city: "şehir",
  district: "ilçe",
  addressLine: "adres",
  postalCode: "posta kodu",
  note: "müşteri notu",
  giftNote: "hediye notu",
  billingName: "fatura adı",
  billingCity: "fatura şehri",
  billingDistrict: "fatura ilçesi",
  billingAddressLine: "fatura adresi",
  billingPostalCode: "fatura posta kodu",
  invoiceType: "fatura türü",
  companyName: "firma",
  taxNumber: "vergi no",
  taxOffice: "vergi dairesi",
} as const;

/**
 * Fixes the buyer's contact, delivery and invoice details. Items, prices and
 * totals are not editable: they are what the buyer agreed to and paid.
 */
export async function updateOrderDetails(
  _state: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const value = (name: string) => formData.get(name) ?? "";
  // Same rules as the checkout form; the terms were accepted at checkout.
  const parsed = checkoutSchema.safeParse({
    fullName: value("fullName"),
    phone: value("phone"),
    email: value("email"),
    city: value("city"),
    district: value("district"),
    addressLine: value("addressLine"),
    postalCode: value("postalCode"),
    note: value("note"),
    giftNote: value("giftNote"),
    billingSeparate: formData.get("billingSeparate") ? "on" : undefined,
    billingName: value("billingName"),
    billingCity: value("billingCity"),
    billingDistrict: value("billingDistrict"),
    billingAddressLine: value("billingAddressLine"),
    billingPostalCode: value("billingPostalCode"),
    invoiceType: value("invoiceType"),
    companyName: value("companyName"),
    taxNumber: value("taxNumber"),
    taxOffice: value("taxOffice"),
    acceptTerms: "on",
  });
  if (!parsed.success) {
    return { error: checkoutIssue(parsed.error) };
  }

  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      status: true,
      fullName: true,
      phone: true,
      email: true,
      city: true,
      district: true,
      addressLine: true,
      postalCode: true,
      note: true,
      giftNote: true,
      billingName: true,
      billingCity: true,
      billingDistrict: true,
      billingAddressLine: true,
      billingPostalCode: true,
      invoiceType: true,
      companyName: true,
      taxNumber: true,
      taxOffice: true,
    },
  });
  if (!order) {
    return { error: "Sipariş bulunamadı." };
  }

  const d = parsed.data;
  const company = d.invoiceType === "COMPANY";
  const next = {
    fullName: d.fullName,
    phone: d.phone,
    email: d.email,
    city: d.city,
    district: d.district,
    addressLine: d.addressLine,
    postalCode: d.postalCode || null,
    note: d.note || null,
    giftNote: d.giftNote || null,
    billingName: d.billingSeparate ? d.billingName : null,
    billingCity: d.billingSeparate ? d.billingCity : null,
    billingDistrict: d.billingSeparate ? d.billingDistrict : null,
    billingAddressLine: d.billingSeparate ? d.billingAddressLine : null,
    billingPostalCode: d.billingSeparate ? d.billingPostalCode || null : null,
    invoiceType: d.invoiceType,
    companyName: company ? d.companyName : null,
    taxNumber: company ? d.taxNumber : null,
    taxOffice: company ? d.taxOffice : null,
  };
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter(
    (key) => (order[key] ?? null) !== next[key],
  );
  if (changed.length === 0) {
    return { error: "Değişiklik yok." };
  }

  await prisma.$transaction([
    prisma.order.update({ where: { id }, data: next }),
    prisma.orderEvent.create({
      data: {
        orderId: id,
        status: order.status,
        note: `Sipariş bilgileri düzenlendi: ${changed
          .map((key) => detailLabels[key])
          .join(", ")}.`,
      },
    }),
  ]);

  revalidatePath("/admin/siparisler");
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}

/** Deletes an order that never became a sale (see deleteBlocker). */
export async function deleteOrder(
  _state: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");

  const blocked = await prisma.$transaction(async (tx) => {
    // Lock the row so a late payment callback cannot settle it meanwhile.
    await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
    const order = await tx.order.findUnique({
      where: { id },
      select: {
        status: true,
        payment: {
          select: { status: true, providerRef: true, updatedAt: true },
        },
        events: { select: { status: true } },
      },
    });
    if (!order) {
      return "Sipariş bulunamadı.";
    }
    const reason = deleteBlocker({
      status: order.status,
      payment: order.payment,
      history: order.events.map((event) => event.status),
    });
    if (reason) {
      return reason;
    }
    // Items, events, payment, shipment and coupon usage go with it.
    await tx.order.delete({ where: { id } });
    return null;
  });
  if (blocked) {
    return { error: blocked };
  }

  revalidatePath("/admin/siparisler");
  revalidatePath("/", "layout");
  redirect(`/admin/siparisler?bildirim=siparis-silindi&iz=${Date.now()}`);
}
