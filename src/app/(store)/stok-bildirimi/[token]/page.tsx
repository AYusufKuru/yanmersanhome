import type { Metadata } from "next";
import Link from "next/link";
import { StockAlertConfirm } from "@/components/storefront/stock-alert-confirm";
import { findPendingStockAlert } from "@/lib/stock-alert";

export const metadata: Metadata = {
  title: "Stok bildirimi onayı",
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function StockAlertConfirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const alert = await findPendingStockAlert(token);

  return (
    <section className="mx-auto w-full max-w-lg px-4 py-12 sm:px-6 sm:py-16">
      <div className="surface-panel rounded-3xl border border-line p-6 text-center sm:p-10">
        <h1 className="font-display text-3xl text-espresso">Stok bildirimi</h1>
        {alert ? (
          <>
            <p className="mt-4 text-base leading-7 text-muted">
              <strong className="text-espresso">{alert.product.name}</strong>{" "}
              yeniden stoğa girdiğinde size bir kez e-posta gönderelim mi?
            </p>
            <StockAlertConfirm token={token} />
          </>
        ) : (
          <>
            <p className="mt-4 text-base leading-7 text-muted">
              Bu bağlantı geçersiz ya da daha önce kullanılmış.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex h-11 items-center rounded-full bg-coffee px-6 text-sm text-background"
            >
              Alışverişe devam et
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
