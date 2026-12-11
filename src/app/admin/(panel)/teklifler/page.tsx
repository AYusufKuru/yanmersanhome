import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import {
  PageHeader,
  primaryButton,
  secondaryButton,
} from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { offerLabel, ruleProblem, type OfferKind } from "@/lib/offer-rules";
import { deleteOffer, duplicateOffer, setOfferActive } from "./actions";

export const metadata: Metadata = { title: "Teklifler" };
export const instant = false;

const kindTitle: Record<OfferKind, string> = {
  CHEAPEST_DISCOUNT: "En uygun ürüne indirim",
  QUANTITY_PERCENT: "Adet indirimi",
  BUNDLE_PRICE: "Set fiyatı",
  SPEND_DISCOUNT: "Tutar indirimi",
};

function kurus(value: { toString(): string } | null) {
  return value === null ? null : Math.round(Number(value.toString()) * 100);
}

const dateText = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

type Status = { text: string; tone: string };

function status(
  offer: { active: boolean; startsAt: Date | null; endsAt: Date | null },
  broken: boolean,
  now: Date,
): Status {
  if (broken) {
    return {
      text: "Hatalı kural",
      tone: "bg-rose-50 text-rose-700 ring-rose-200",
    };
  }
  if (!offer.active) {
    return {
      text: "Durduruldu",
      tone: "bg-stone-100 text-stone-600 ring-stone-200",
    };
  }
  if (offer.endsAt && offer.endsAt <= now) {
    return {
      text: "Süresi doldu",
      tone: "bg-stone-100 text-stone-600 ring-stone-200",
    };
  }
  if (offer.startsAt && offer.startsAt > now) {
    return { text: "Planlandı", tone: "bg-sky-50 text-sky-800 ring-sky-200" };
  }
  return {
    text: "Yayında",
    tone: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  };
}

export default async function OffersPage() {
  await requireAdmin();
  const offers = await prisma.offer.findMany({
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      kind: true,
      scope: true,
      minQuantity: true,
      rewardQuantity: true,
      percent: true,
      amount: true,
      minSubtotal: true,
      maxApplications: true,
      combinesWithCoupon: true,
      startsAt: true,
      endsAt: true,
      active: true,
      products: {
        select: { product: { select: { name: true } } },
        orderBy: { product: { name: "asc" } },
        take: 4,
      },
      categories: {
        select: { category: { select: { name: true } } },
        orderBy: { category: { name: "asc" } },
      },
      _count: { select: { products: true } },
    },
  });
  const now = new Date();

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Teklifler"
        description="Sepette otomatik uygulanan indirimler. Bir ürün birden fazla kampanyaya girerse müşteriye en çok kazandıran uygulanır; her ürün tek kampanyada indirim alır."
        actions={
          <Link href="/admin/teklifler/yeni" className={primaryButton}>
            Yeni teklif
          </Link>
        }
      />

      {offers.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-14 text-center">
          <p className="font-display text-2xl text-espresso">
            Henüz kampanya yok
          </p>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted">
            “2. ürüne %50”, “3 al 2 öde”, “3 ürün ₺1.000” ya da “₺2.000 üzeri
            ₺250 indirim” gibi kampanyalar oluşturabilirsiniz.
          </p>
          <Link
            href="/admin/teklifler/yeni"
            className={`${primaryButton} mt-5`}
          >
            İlk kampanyayı oluştur
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {offers.map((offer) => {
            const rule = {
              ...offer,
              id: offer.id,
              amountKurus: kurus(offer.amount),
              minSubtotalKurus: kurus(offer.minSubtotal),
              productIds: null,
              categoryIds: null,
            };
            const broken = ruleProblem(rule) !== null;
            const badge = status(offer, broken, now);
            const scope =
              offer.scope === "ALL"
                ? "Tüm ürünler"
                : offer.scope === "CATEGORIES"
                  ? offer.categories
                      .map((item) => item.category.name)
                      .join(", ") || "Kategori yok"
                  : offer._count.products === 0
                    ? "Ürün yok"
                    : `${offer.products.map((item) => item.product.name).join(", ")}${
                        offer._count.products > offer.products.length
                          ? ` ve ${offer._count.products - offer.products.length} ürün daha`
                          : ""
                      }`;
            return (
              <li
                key={offer.id}
                className={`flex flex-col rounded-xl border border-line bg-card p-4 sm:p-5 ${
                  offer.active ? "" : "opacity-75"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted">
                      {kindTitle[offer.kind]}
                    </p>
                    <p className="font-display mt-0.5 text-xl leading-snug text-espresso">
                      {offerLabel(rule)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badge.tone}`}
                  >
                    {badge.text}
                  </span>
                </div>
                <dl className="mt-3 grid gap-1 text-sm">
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted">Ürünler</dt>
                    <dd
                      className="min-w-0 truncate text-espresso"
                      title={scope}
                    >
                      {scope}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted">Tarih</dt>
                    <dd className="text-espresso">
                      {offer.startsAt || offer.endsAt
                        ? `${offer.startsAt ? dateText.format(offer.startsAt) : "Şimdiden"} – ${
                            offer.endsAt
                              ? dateText.format(offer.endsAt)
                              : "süresiz"
                          }`
                        : "Süresiz"}
                    </dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-muted">Kupon</dt>
                    <dd className="text-espresso">
                      {offer.combinesWithCoupon
                        ? "Birlikte geçerli"
                        : "Birleşmez"}
                      {offer.maxApplications
                        ? ` · siparişte en fazla ${offer.maxApplications} kez`
                        : ""}
                    </dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <Link
                    href={`/admin/teklifler/${offer.id}`}
                    className={secondaryButton}
                  >
                    Düzenle
                  </Link>
                  <form action={setOfferActive}>
                    <input type="hidden" name="id" value={offer.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={offer.active ? "false" : "true"}
                    />
                    <button type="submit" className={secondaryButton}>
                      {offer.active ? "Durdur" : "Yayınla"}
                    </button>
                  </form>
                  <form action={duplicateOffer}>
                    <input type="hidden" name="id" value={offer.id} />
                    <button type="submit" className={secondaryButton}>
                      Kopyala
                    </button>
                  </form>
                  <ConfirmDelete
                    action={deleteOffer}
                    id={offer.id}
                    title="Kampanya silinsin mi?"
                    text="Kampanya mağazadan hemen kalkar. Verilmiş siparişler etkilenmez."
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
