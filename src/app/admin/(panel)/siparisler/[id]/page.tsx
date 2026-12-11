import type { Metadata } from "next";
import { billingAddressText } from "@/lib/order-view";
import { notFound } from "next/navigation";
import type { OrderStatus } from "@/generated/prisma/client";
import { OrderStatusForm, ShipmentForm } from "@/components/admin/order-forms";
import {
  DeleteOrder,
  OrderDetailsEditor,
} from "@/components/admin/order-details-form";
import {
  OrderStatusBadge,
  PageHeader,
  Panel,
} from "@/components/admin/admin-ui";
import { canSetStatus, deleteBlocker } from "@/lib/admin/order-flow";
import { orderStatuses } from "@/lib/admin/order-schema";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/format";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/order-status";

export const metadata: Metadata = { title: "Sipariş" };
export const instant = false;

type AdminOrderPageProps = {
  params: Promise<{ id: string }>;
};

function money(value: { toString(): string }) {
  return formatPrice(Number(value.toString()));
}

export default async function AdminOrderPage({ params }: AdminOrderPageProps) {
  await requireAdmin();
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      number: true,
      status: true,
      email: true,
      fullName: true,
      phone: true,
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
      subtotal: true,
      discount: true,
      shippingFee: true,
      total: true,
      couponCode: true,
      offerSummary: true,
      createdAt: true,
      payment: {
        select: {
          status: true,
          provider: true,
          providerRef: true,
          updatedAt: true,
        },
      },
      shipment: { select: { carrier: true, trackingNumber: true } },
      items: {
        select: {
          id: true,
          productName: true,
          sizeLabel: true,
          sku: true,
          quantity: true,
          lineTotal: true,
        },
      },
      events: {
        orderBy: { createdAt: "asc" },
        select: { id: true, status: true, note: true, createdAt: true },
      },
    },
  });
  if (!order) {
    notFound();
  }

  const allowed = orderStatuses.filter((status) =>
    canSetStatus(order.status, status as OrderStatus),
  );
  const closed = order.status === "CANCELLED" || order.status === "REFUNDED";
  const blocker = deleteBlocker({
    status: order.status,
    payment: order.payment,
    history: order.events.map((event) => event.status),
  });

  const rows: [string, string][] = [
    ["Ara toplam", money(order.subtotal)],
    ["İndirim", money(order.discount)],
    ["Kargo ücreti", money(order.shippingFee)],
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        back={{ href: "/admin/siparisler", label: "Siparişler" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.number}
            <OrderStatusBadge status={order.status} />
          </span>
        }
        description={`${formatDate(order.createdAt)} · ${
          order.payment
            ? paymentStatusLabel(order.payment.status, order.payment.provider)
            : "Ödeme kaydı yok"
        }`}
        actions={
          <OrderDetailsEditor
            order={{
              id: order.id,
              fullName: order.fullName,
              phone: order.phone,
              email: order.email,
              city: order.city,
              district: order.district,
              addressLine: order.addressLine,
              postalCode: order.postalCode,
              note: order.note,
              giftNote: order.giftNote,
              billingName: order.billingName,
              billingCity: order.billingCity,
              billingDistrict: order.billingDistrict,
              billingAddressLine: order.billingAddressLine,
              billingPostalCode: order.billingPostalCode,
              invoiceType: order.invoiceType,
              companyName: order.companyName,
              taxNumber: order.taxNumber,
              taxOffice: order.taxOffice,
            }}
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel flush title={`Ürünler (${order.items.length})`}>
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 px-4 py-3 text-sm sm:px-5"
                >
                  <span className="min-w-0">
                    <span className="block text-espresso">
                      {item.productName}
                    </span>
                    <span className="block text-xs text-muted">
                      {item.sku}
                      {item.sizeLabel ? ` · ${item.sizeLabel}` : ""} ·{" "}
                      {item.quantity} adet
                    </span>
                  </span>
                  <span className="text-espresso tabular-nums">
                    {money(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line bg-cream/30 px-4 py-3 text-sm sm:px-5">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd className="tabular-nums">{value}</dd>
                </div>
              ))}
              {order.offerSummary ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Kampanya</dt>
                  <dd className="text-right">{order.offerSummary}</dd>
                </div>
              ) : null}
              {order.couponCode ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Kupon</dt>
                  <dd>{order.couponCode}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 pt-1 text-base font-semibold text-espresso">
                <dt>Toplam</dt>
                <dd className="tabular-nums">{money(order.total)}</dd>
              </div>
            </dl>
          </Panel>

          {order.note || order.giftNote ? (
            <Panel title="Notlar">
              <div className="space-y-3 text-sm">
                {order.note ? (
                  <div>
                    <p className="text-xs text-muted">Müşteri notu</p>
                    <p className="mt-0.5 whitespace-pre-line text-espresso">
                      {order.note}
                    </p>
                  </div>
                ) : null}
                {order.giftNote ? (
                  <div className="rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200 ring-inset">
                    <p className="text-xs text-amber-800">
                      Hediye notu · pakete eklenecek
                    </p>
                    <p className="mt-0.5 whitespace-pre-line text-espresso">
                      {order.giftNote}
                    </p>
                  </div>
                ) : null}
              </div>
            </Panel>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Müşteri ve teslimat">
              <div className="space-y-0.5 text-sm leading-6 text-muted">
                <p className="text-espresso">{order.fullName}</p>
                <p>
                  <a
                    href={`tel:${order.phone}`}
                    className="hover:text-espresso"
                  >
                    {order.phone}
                  </a>
                </p>
                <p>
                  <a
                    href={`mailto:${order.email}`}
                    className="break-all hover:text-espresso"
                  >
                    {order.email}
                  </a>
                </p>
                <p>
                  {order.addressLine}, {order.district} / {order.city}
                  {order.postalCode ? ` ${order.postalCode}` : ""}
                </p>
              </div>
            </Panel>
            <Panel title="Fatura">
              <div className="space-y-0.5 text-sm leading-6 text-muted">
                {order.invoiceType === "COMPANY" ? (
                  <>
                    <p className="text-espresso">{order.companyName}</p>
                    <p>Vergi no: {order.taxNumber}</p>
                    <p>Vergi dairesi: {order.taxOffice}</p>
                  </>
                ) : (
                  <p className="text-espresso">Bireysel fatura</p>
                )}
                <p>
                  Fatura adresi:{" "}
                  {billingAddressText(order) ?? "teslimat adresiyle aynı"}
                </p>
              </div>
            </Panel>
          </div>

          <Panel title="Geçmiş">
            <ol className="relative space-y-4 border-l border-line pl-5 text-sm">
              {order.events.map((event) => (
                <li key={event.id} className="relative">
                  <span
                    className="absolute top-1.5 -left-[1.4rem] h-2 w-2 rounded-full bg-coffee ring-4 ring-card"
                    aria-hidden
                  />
                  <p className="text-espresso">
                    {orderStatusLabel[event.status]}
                  </p>
                  <p className="text-xs text-muted">
                    {formatDate(event.createdAt)}
                    {event.note ? ` · ${event.note}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <Panel title="Durum">
            <p className="-mt-2 mb-3 text-xs leading-5 text-muted">
              İptal ve iade stoğu geri alır. Test ödemesinde para iadesi
              yapılmaz.
            </p>
            <OrderStatusForm
              id={order.id}
              status={order.status}
              allowed={allowed}
            />
          </Panel>
          <Panel title="Kargo">
            {closed || order.status === "PENDING" ? (
              <p className="text-sm leading-6 text-muted">
                {order.status === "PENDING"
                  ? "Ödeme bekleyen siparişe kargo yazılmaz."
                  : "Kapanmış siparişe kargo yazılmaz."}
              </p>
            ) : (
              <>
                <p className="-mt-2 mb-3 text-xs leading-5 text-muted">
                  Takip numarası, hazırlanan siparişi kargoya verilmiş sayar.
                </p>
                <ShipmentForm
                  id={order.id}
                  carrier={order.shipment?.carrier ?? ""}
                  trackingNumber={order.shipment?.trackingNumber ?? ""}
                />
              </>
            )}
          </Panel>
          <Panel title="Siparişi sil">
            <DeleteOrder
              id={order.id}
              number={order.number}
              blocker={blocker}
            />
          </Panel>
        </aside>
      </div>
    </div>
  );
}
