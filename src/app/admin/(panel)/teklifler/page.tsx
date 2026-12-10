import type { Metadata } from "next";
import { OfferForm } from "@/components/admin/offer-form";
import { ConfirmDelete } from "@/components/admin/confirm-delete";
import { Panel } from "@/components/admin/admin-ui";
import { offerLabel } from "@/lib/offer";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { deleteOffer, setOfferActive } from "./actions";

export const metadata: Metadata = { title: "Teklifler" };
export const instant = false;

type OffersPageProps = {
  searchParams: Promise<{ hata?: string }>;
};

export default async function OffersPage({ searchParams }: OffersPageProps) {
  await requireAdmin();
  const { hata } = await searchParams;
  const [offers, products] = await Promise.all([
    prisma.offer.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        minQuantity: true,
        percent: true,
        active: true,
        products: {
          select: { product: { select: { name: true } } },
          orderBy: { product: { name: "asc" } },
        },
      },
    }),
    prisma.product.findMany({
      where: { status: { in: ["ACTIVE", "DRAFT"] } },
      orderBy: { name: "asc" },
      select: { id: true, name: true, status: true },
    }),
  ]);

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-6 sm:py-8 sm:px-6 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-3xl text-espresso">Teklifler</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Adet dolunca seçilen ürünün satır tutarına yüzde indirim uygulanır.
          Örnek: 2 ürün alana %50 indirim.
        </p>
        {hata === "cakisma" ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            Bu ürünlerden birinin aktif teklifi var. Önce onu pasifleştirin.
          </p>
        ) : null}
        {offers.length === 0 ? (
          <p className="mt-8 text-base text-muted">Henüz teklif yok.</p>
        ) : (
          <ul className="mt-8 flex flex-col gap-3">
            {offers.map((offer) => (
              <li
                key={offer.id}
                className="rounded-xl border border-line bg-card px-4 py-3"
              >
                <p className="text-base text-espresso">
                  {offerLabel(offer)}
                  {offer.active ? "" : " · pasif"}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {offer.products.map((item) => item.product.name).join(", ") ||
                    "Ürün yok"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={setOfferActive}>
                    <input type="hidden" name="id" value={offer.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={offer.active ? "false" : "true"}
                    />
                    <button
                      type="submit"
                      className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm text-espresso"
                    >
                      {offer.active ? "Pasifleştir" : "Aktifleştir"}
                    </button>
                  </form>
                  <ConfirmDelete
                    action={deleteOffer}
                    id={offer.id}
                    title="Teklif silinsin mi?"
                    text="Teklif mağazadan hemen kalkar."
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Panel title="Yeni teklif" className="self-start">
        <OfferForm products={products} />
      </Panel>
    </section>
  );
}
