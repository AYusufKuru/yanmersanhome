import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IyzicoPayForm } from "@/components/storefront/iyzico-pay-form";
import { MockPaymentForm } from "@/components/storefront/mock-payment-form";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { getSellerProfile } from "@/lib/legal-identity";
import { activeProvider, liveChargeClosed } from "@/lib/payments/providers";

export const metadata: Metadata = { title: "Ödeme" };
export const instant = false;

type PaymentPageProps = {
  params: Promise<{ token: string }>;
};

export default async function PaymentPage({ params }: PaymentPageProps) {
  const { token } = await params;
  const order = await prisma.order.findUnique({
    where: { lookupToken: token },
    select: {
      number: true,
      status: true,
      total: true,
      payment: { select: { status: true, provider: true, providerRef: true } },
    },
  });
  if (!order) {
    notFound();
  }

  // Test screen only while the mock provider is really active.
  const mock =
    order.payment?.provider === "mock" && activeProvider() === "mock";
  const { email } = await getSellerProfile();
  const paid = order.payment?.status === "SUCCEEDED" || order.status === "PAID";
  const failed =
    order.payment?.status === "FAILED" && order.status === "PENDING";
  // Live states. A charge whose goods ran out leaves the order PENDING.
  const live = !mock && activeProvider() === "iyzico";
  const confirmed = order.status !== "PENDING" && order.status !== "CANCELLED";
  const chargedNoStock =
    order.payment?.status === "SUCCEEDED" && order.status === "PENDING";
  const underReview =
    order.status === "PENDING" &&
    order.payment?.provider === "iyzico" &&
    order.payment.status === "PENDING" &&
    Boolean(order.payment.providerRef);
  const canPay =
    live &&
    !liveChargeClosed() &&
    order.status === "PENDING" &&
    order.payment?.status !== "SUCCEEDED" &&
    !underReview;

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="surface-panel rounded-3xl border border-line p-6 sm:p-8">
        <p className="text-xs tracking-[0.18em] text-coffee uppercase">
          {mock ? "Test ödeme" : "Ödeme"}
        </p>
        <h1 className="font-display mt-3 text-4xl text-espresso">
          {order.number}
        </h1>
        {mock ? (
          <p className="mt-3 text-base leading-7 text-muted">
            Bu ekran test içindir. Kart bilgisi istenmez ve para çekilmez.
            Sayfaya geri dönmek ödemeyi başarılı saymaz.
          </p>
        ) : null}
        <p className="mt-6 text-sm text-muted">Tutar</p>
        <p className="font-display text-3xl text-espresso">
          {formatPrice(Number(order.total.toString()))}
        </p>
        {paid && mock ? (
          <p className="mt-6 text-sm leading-6 text-espresso">
            Test ödemesi kaydedildi. Sipariş ödendi olarak işaretlendi. Gerçek
            tahsilat yapılmadı.
          </p>
        ) : null}
        {!mock && confirmed ? (
          <p className="mt-6 text-sm leading-6 text-espresso">
            Ödeme alındı. Sipariş hazırlanmak üzere sıraya alındı.
          </p>
        ) : null}
        {!mock && chargedNoStock ? (
          <p role="alert" className="mt-6 text-sm leading-6 text-danger">
            Ödemeniz alındı ancak siparişteki bir parçanın stoğu tükendiği için
            sipariş onaylanamadı. Tutar kartınıza iade edilecek; sorularınız
            için {email} adresine yazabilirsiniz.
          </p>
        ) : null}
        {!mock && underReview ? (
          <p className="mt-6 text-sm leading-6 text-espresso">
            Ödemeniz iyzico tarafından inceleniyor. Onaylandığında sipariş
            hazırlanmaya başlar; yeniden ödeme yapmayın.
          </p>
        ) : null}
        {canPay && failed ? (
          <p className="mt-6 text-sm leading-6 text-espresso">
            Son ödeme denemesi başarısız oldu, para çekilmedi. Yeniden
            deneyebilirsiniz.
          </p>
        ) : null}
        {canPay ? <IyzicoPayForm token={token} retry={failed} /> : null}
        {failed && mock ? (
          <p className="mt-6 text-sm leading-6 text-espresso">
            Son test denemesi başarısız. Sipariş ödenmedi. Yeniden
            deneyebilirsiniz.
          </p>
        ) : null}
        {!mock &&
        !paid &&
        !canPay &&
        !underReview &&
        order.status === "PENDING" ? (
          <p role="alert" className="mt-6 text-sm leading-6 text-danger">
            Online ödeme şu an alınamıyor. Siparişiniz kaydedildi, ödeme
            alınmadı. Sorularınız için {email} adresine yazabilirsiniz.
          </p>
        ) : null}
        {mock && order.status === "PENDING" ? (
          <MockPaymentForm token={token} />
        ) : null}
        <Link
          href={`/siparis/${token}`}
          className="mt-8 inline-block text-sm text-coffee"
        >
          Sipariş kaydına dön
        </Link>
      </div>
    </section>
  );
}
