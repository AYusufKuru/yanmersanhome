import type { ReactNode } from "react";
import Link from "next/link";
import { logout } from "@/app/admin/actions";
import { LogoutIcon, StoreIcon } from "@/components/admin/admin-icons";
import { AdminNav, type AdminNavCounts } from "@/components/admin/admin-nav";
import { AdminToastProvider } from "@/components/admin/admin-toast";
import { AdminBackButton } from "@/components/storefront/site-back-button";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const instant = false;

function Brand() {
  return (
    <Link href="/admin" className="flex items-baseline gap-2">
      <span className="font-display text-lg text-espresso">Yanmersanhome</span>
      <span className="text-[10px] tracking-[0.16em] text-coffee uppercase">
        Yönetim
      </span>
    </Link>
  );
}

export default async function AdminPanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdmin();
  const [toShip, stockAlerts, openQuestions] = await Promise.all([
    prisma.order.count({ where: { status: { in: ["PAID", "PREPARING"] } } }),
    prisma.stockAlert.count({ where: { confirmedAt: { not: null } } }),
    prisma.productQuestion.count({
      where: { answers: { none: { user: { role: "ADMIN" } } } },
    }),
  ]);
  const counts: AdminNavCounts = { toShip, stockAlerts, openQuestions };

  return (
    <AdminToastProvider>
      <div className="min-h-screen lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-line bg-cream/40 lg:block">
          <div className="sticky top-0 flex h-screen flex-col px-3 py-5">
            <div className="px-3">
              <Brand />
            </div>
            <div className="mt-8 flex-1 overflow-y-auto">
              <AdminNav counts={counts} variant="sidebar" />
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <Link
                href="/"
                target="_blank"
                className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-muted hover:bg-card/60 hover:text-espresso"
              >
                <StoreIcon />
                Mağazayı aç
              </Link>
              <p
                className="mt-2 truncate px-3 text-xs text-muted"
                title={admin.email}
              >
                {admin.email}
              </p>
              <form action={logout} className="mt-1">
                <button
                  type="submit"
                  className="flex h-9 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-muted hover:bg-card/60 hover:text-espresso"
                >
                  <LogoutIcon />
                  Çıkış
                </button>
              </form>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b border-line bg-background/95 px-4 pt-3 backdrop-blur lg:hidden">
            <div className="flex items-center gap-2 pb-2">
              <Brand />
              <Link
                href="/"
                target="_blank"
                aria-label="Mağazayı aç"
                className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-cream"
              >
                <StoreIcon />
              </Link>
              <form action={logout}>
                <button
                  type="submit"
                  aria-label="Çıkış"
                  className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-cream"
                >
                  <LogoutIcon />
                </button>
              </form>
            </div>
            <AdminNav counts={counts} variant="bar" />
          </header>
          <main>
            <AdminBackButton />
            {children}
          </main>
        </div>
      </div>
    </AdminToastProvider>
  );
}
