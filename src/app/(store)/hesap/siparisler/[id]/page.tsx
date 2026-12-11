import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderReceipt } from "@/components/storefront/order-receipt";
import { requireCustomer } from "@/lib/account";
import { prisma } from "@/lib/db";
import { orderLead, orderReceiptSelect, presentOrder } from "@/lib/order-view";
import { activeProvider, localPreview } from "@/lib/payments/providers";

export const metadata: Metadata = { title: "Sipariş" };
export const instant = false;

type MemberOrderPageProps = {
  params: Promise<{ id: string }>;
};

export default async function MemberOrderPage({
  params,
}: MemberOrderPageProps) {
  const customer = await requireCustomer();
  const { id } = await params;
  const order = await prisma.order.findFirst({
    where: { id, userId: customer.id },
    select: orderReceiptSelect,
  });
  if (!order) {
    notFound();
  }

  // A pending mock order is only payable as a test while mock is active.
  // Local preview reads as the live store.
  const testPayment =
    order.payment?.provider === "mock" &&
    !localPreview() &&
    (order.status !== "PENDING" || activeProvider() === "mock");
  const lead = orderLead(
    order.status,
    order.payment?.status === "FAILED" && order.status === "PENDING",
    testPayment,
  );

  return (
    <>
      <OrderReceipt order={presentOrder(order)} lead={lead}>
        {order.status === "PENDING" ? (
          // Plain <a>: token pages must open with a full page load so loaded
          // analytics never sees the token URL.
          <a
            href={`/siparis/${order.lookupToken}/odeme`}
            className="inline-flex h-12 items-center rounded-full bg-coffee px-6 text-sm text-background"
          >
            {testPayment ? "Test ödemesine geç" : "Ödemeye geç"}
          </a>
        ) : null}
        <Link href="/hesap?bolum=siparisler" className="text-sm text-coffee">
          Siparişlere dön
        </Link>
      </OrderReceipt>
    </>
  );
}
