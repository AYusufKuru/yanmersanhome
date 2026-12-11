import type { Metadata } from "next";
import { PageHeader, Panel } from "@/components/admin/admin-ui";
import { ShippingForm } from "@/components/admin/shipping-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Kargo ayarları" };
export const instant = false;

function lira(value: { toString(): string } | null | undefined) {
  return value === null || value === undefined
    ? null
    : Number(value.toString());
}

function summary(fee: number, free: number | null) {
  if (fee <= 0) {
    return "Şu an tüm siparişlerde kargo ücretsiz.";
  }
  return free
    ? `Şu an kargo ${formatPrice(fee)}; ${formatPrice(free)} ve üzeri siparişlerde ücretsiz.`
    : `Şu an her siparişte kargo ${formatPrice(fee)}; ücretsiz kargo sınırı yok.`;
}

export default async function SettingsPage() {
  await requireAdmin();
  const settings = await prisma.siteSetting.findUnique({
    where: { id: "default" },
    select: {
      shippingFee: true,
      freeShippingLimit: true,
      minOrderAmount: true,
    },
  });
  const shippingFee = lira(settings?.shippingFee) ?? 0;
  const freeShippingLimit = lira(settings?.freeShippingLimit);
  const minOrderAmount = lira(settings?.minOrderAmount);

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Kargo ayarları"
        description="Kargo ücreti ve sınırlar sepette, ödemede, ürün sayfalarında ve sözleşme metinlerinde hemen güncellenir. Verilmiş siparişlerin tutarı değişmez."
      />
      <Panel title="Kargo">
        <p className="mb-5 rounded-lg bg-cream/60 px-3 py-2 text-sm text-espresso">
          {summary(shippingFee, freeShippingLimit)}
        </p>
        <ShippingForm
          shippingFee={shippingFee}
          freeShippingLimit={freeShippingLimit}
          minOrderAmount={minOrderAmount}
        />
      </Panel>
    </section>
  );
}
