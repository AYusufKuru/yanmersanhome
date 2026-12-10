import type { Metadata } from "next";
import Link from "next/link";
import { PlusIcon } from "@/components/admin/admin-icons";
import {
  OrderStatusBadge,
  PageHeader,
  Panel,
  primaryButton,
  StockCount,
} from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Yönetim",
};

export const instant = false;

const lowStockLimit = 3;
const soldStatuses = ["PAID", "PREPARING", "SHIPPED", "DELIVERED"] as const;

/** Read after requireAdmin, so the page is already request-time. */
function daysAgo(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export default async function AdminHomePage() {
  await requireAdmin();
  const since = daysAgo(30);
  const [
    toShip,
    awaitingPayment,
    soldOut,
    stockAlerts,
    sales,
    recentOrders,
    lowStock,
  ] = await Promise.all([
    prisma.order.count({ where: { status: { in: ["PAID", "PREPARING"] } } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.product.count({ where: { status: "ACTIVE", stock: { lt: 1 } } }),
    prisma.stockAlert.count(),
    prisma.order.aggregate({
      where: { status: { in: [...soldStatuses] }, createdAt: { gte: since } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        number: true,
        fullName: true,
        total: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.product.findMany({
      where: { status: "ACTIVE", stock: { lte: lowStockLimit } },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
      take: 6,
      select: {
        id: true,
        name: true,
        stock: true,
        _count: { select: { stockAlerts: true } },
      },
    }),
  ]);

  const revenue = Number(sales._sum.total?.toString() ?? 0);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Genel bakış"
        description="Bugün ilgilenmeniz gerekenler."
        actions={
          <Link href="/admin/urunler/yeni" className={primaryButton}>
            <PlusIcon className="h-4 w-4" />
            Yeni ürün
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          href="/admin/siparisler?durum=hazirlanacak"
          label="Hazırlanacak sipariş"
          value={toShip}
          tone={toShip > 0 ? "attention" : "calm"}
        />
        <Stat
          href="/admin/siparisler?durum=odeme-bekleyen"
          label="Ödeme bekleyen"
          value={awaitingPayment}
        />
        <Stat
          href="/admin/urunler?durum=tukendi"
          label="Stokta olmayan ürün"
          value={soldOut}
          tone={soldOut > 0 ? "attention" : "calm"}
        />
        <Stat
          href="/admin/stok-bildirimleri"
          label="Bekleyen stok bildirimi"
          value={stockAlerts}
        />
      </div>

      <p className="mt-3 text-sm text-muted">
        Son 30 günde {sales._count} sipariş ·{" "}
        <span className="text-espresso tabular-nums">
          {formatPrice(revenue)}
        </span>{" "}
        (ödemesi alınan, iptal ve iade hariç)
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          flush
          title="Son siparişler"
          action={
            <Link
              href="/admin/siparisler"
              className="text-sm text-muted hover:text-espresso"
            >
              Tümü →
            </Link>
          }
        >
          {recentOrders.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted sm:px-5">
              Henüz sipariş yok.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/siparisler/${order.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-cream/40 sm:px-5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-espresso">
                        {order.fullName}
                      </span>
                      <span className="block text-xs text-muted">
                        {order.number} · {formatDate(order.createdAt)}
                      </span>
                    </span>
                    <OrderStatusBadge status={order.status} />
                    <span className="w-24 text-right text-sm text-espresso tabular-nums">
                      {formatPrice(Number(order.total.toString()))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          flush
          title={`Stoğu azalan (${lowStockLimit} ve altı)`}
          action={
            <Link
              href="/admin/urunler"
              className="text-sm text-muted hover:text-espresso"
            >
              Ürünler →
            </Link>
          }
        >
          {lowStock.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted sm:px-5">
              Bütün yayındaki ürünlerde yeterli stok var.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {lowStock.map((product) => (
                <li key={product.id}>
                  <Link
                    href={`/admin/urunler/${product.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-cream/40 sm:px-5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-espresso">
                        {product.name}
                      </span>
                      {product._count.stockAlerts > 0 ? (
                        <span className="block text-xs text-muted">
                          {product._count.stockAlerts} kişi haber bekliyor
                        </span>
                      ) : null}
                    </span>
                    <StockCount stock={product.stock} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Stat({
  href,
  label,
  value,
  tone = "calm",
}: {
  href: string;
  label: string;
  value: number;
  tone?: "calm" | "attention";
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-line bg-card p-4 transition hover:border-coffee/40"
    >
      <span className="flex items-center gap-2 text-xs text-muted">
        {tone === "attention" ? (
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden />
        ) : null}
        {label}
      </span>
      <span className="mt-2 block text-2xl font-semibold text-espresso tabular-nums">
        {value}
      </span>
    </Link>
  );
}
