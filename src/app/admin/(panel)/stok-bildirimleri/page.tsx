import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { deleteStockAlert } from "./actions";

export const metadata: Metadata = { title: "Stok bildirimleri" };
export const instant = false;

type StockAlertsPageProps = {
  searchParams: Promise<{ bildirim?: string; hata?: string }>;
};

export default async function StockAlertsPage({
  searchParams,
}: StockAlertsPageProps) {
  await requireAdmin();
  const { bildirim, hata } = await searchParams;
  const alerts = await prisma.stockAlert.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      createdAt: true,
      confirmedAt: true,
      product: { select: { id: true, name: true, stock: true } },
    },
  });

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl text-espresso">Stok bildirimleri</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        “Gelince haber ver” ile bekleyen e-postalar. Ürün stoğa girince her
        adrese bir kez e-posta gider ve adres silinir. E-postadaki bağlantıyla
        onaylanmayan kayıtlara bildirim gitmez; 7 gün sonra silinir. Rızasını
        geri alan müşterinin kaydını buradan silin.
      </p>
      {bildirim === "silindi" ? (
        <p role="status" className="mt-4 text-sm text-espresso">
          Kayıt silindi.
        </p>
      ) : null}
      {hata === "gecersiz" ? (
        <p role="alert" className="mt-4 text-sm text-danger">
          Kayıt bulunamadı.
        </p>
      ) : null}
      {alerts.length === 0 ? (
        <p className="mt-8 text-base text-muted">Bekleyen bildirim yok.</p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-card px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-base break-all text-espresso">
                  {alert.email}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <Link
                    href={`/admin/urunler/${alert.product.id}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {alert.product.name}
                  </Link>
                  {` · stok ${alert.product.stock} · ${formatDate(alert.createdAt)}`}
                  {alert.confirmedAt ? "" : " · e-posta onayı bekliyor"}
                </p>
              </div>
              <form action={deleteStockAlert}>
                <input type="hidden" name="id" value={alert.id} />
                <button
                  type="submit"
                  aria-label={`${alert.email} kaydını sil`}
                  className="inline-flex h-10 items-center rounded-lg border border-danger px-4 text-sm text-danger"
                >
                  Sil
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
