import type { Metadata } from "next";
import Link from "next/link";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { SearchIcon } from "@/components/admin/admin-icons";
import {
  FilterTabs,
  OrderStatusBadge,
  PageHeader,
} from "@/components/admin/admin-ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, formatPrice } from "@/lib/format";
import { paymentStatusLabel } from "@/lib/order-status";

export const metadata: Metadata = { title: "Siparişler" };
export const instant = false;

const filters: { id: string; label: string; statuses: OrderStatus[] }[] = [
  { id: "", label: "Tümü", statuses: [] },
  {
    id: "hazirlanacak",
    label: "Hazırlanacak",
    statuses: ["PAID", "PREPARING"],
  },
  { id: "odeme-bekleyen", label: "Ödeme bekleyen", statuses: ["PENDING"] },
  { id: "kargoda", label: "Kargoda", statuses: ["SHIPPED"] },
  { id: "teslim", label: "Teslim edilen", statuses: ["DELIVERED"] },
  { id: "iptal", label: "İptal / iade", statuses: ["CANCELLED", "REFUNDED"] },
];

type OrdersPageProps = {
  searchParams: Promise<{ durum?: string; q?: string }>;
};

export default async function AdminOrdersPage({
  searchParams,
}: OrdersPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const active =
    filters.find((filter) => filter.id === params.durum) ?? filters[0];
  const status = active.id;
  const query = (params.q ?? "").trim().slice(0, 80);

  const search: Prisma.OrderWhereInput | undefined = query
    ? {
        OR: [
          { number: { contains: query, mode: "insensitive" } },
          { fullName: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { phone: { contains: query } },
        ],
      }
    : undefined;

  const [orders, grouped] = await Promise.all([
    prisma.order.findMany({
      where: {
        ...(active.statuses.length > 0
          ? { status: { in: active.statuses } }
          : {}),
        ...search,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        number: true,
        fullName: true,
        email: true,
        total: true,
        status: true,
        createdAt: true,
        payment: { select: { status: true, provider: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: search,
      _count: true,
    }),
  ]);

  const countFor = (statuses: OrderStatus[]) =>
    grouped
      .filter((row) => statuses.length === 0 || statuses.includes(row.status))
      .reduce((sum, row) => sum + row._count, 0);

  const hrefFor = (id: string) => {
    const next = new URLSearchParams();
    if (id) next.set("durum", id);
    if (query) next.set("q", query);
    const qs = next.toString();
    return qs ? `/admin/siparisler?${qs}` : "/admin/siparisler";
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Siparişler"
        description="Kargo firması ve takip numarası siparişin içinden yazılır."
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          label="Sipariş durumu"
          current={status}
          hrefFor={hrefFor}
          items={filters.map((filter) => ({
            id: filter.id,
            label: filter.label,
            count: countFor(filter.statuses),
          }))}
        />
        <form action="/admin/siparisler" className="relative lg:w-72">
          {status ? <input type="hidden" name="durum" value={status} /> : null}
          <label htmlFor="siparis-ara" className="sr-only">
            Sipariş ara
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="siparis-ara"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="No, ad, e-posta veya telefon"
            className="h-10 w-full rounded-lg border border-line bg-card pr-3 pl-9 text-sm text-espresso outline-none placeholder:text-muted focus:border-coffee"
          />
        </form>
      </div>

      {orders.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
          {query
            ? `“${query}” için sipariş bulunamadı.`
            : "Bu süzgeçte sipariş yok."}
        </p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="hidden border-b border-line bg-cream/40 text-xs text-muted sm:table-header-group">
              <tr>
                <th className="px-4 py-2.5 font-medium">Sipariş</th>
                <th className="px-4 py-2.5 font-medium">Müşteri</th>
                <th className="hidden px-4 py-2.5 font-medium md:table-cell">
                  Tarih
                </th>
                <th className="px-4 py-2.5 font-medium">Durum</th>
                <th className="px-4 py-2.5 text-right font-medium">Tutar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((order) => (
                <tr
                  key={order.id}
                  className="relative grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-4 py-3 hover:bg-cream/40 sm:table-row sm:p-0"
                >
                  <td className="sm:px-4 sm:py-3">
                    <Link
                      href={`/admin/siparisler/${order.id}`}
                      className="font-medium text-espresso before:absolute before:inset-0 before:content-['']"
                    >
                      {order.number}
                    </Link>
                    <span className="block text-xs text-muted">
                      {order._count.items} kalem
                      {order.payment
                        ? ` · ${paymentStatusLabel(order.payment.status, order.payment.provider)}`
                        : ""}
                    </span>
                  </td>
                  <td className="order-3 min-w-0 sm:order-none sm:px-4 sm:py-3">
                    <span className="block truncate text-espresso">
                      {order.fullName}
                    </span>
                    <span className="hidden truncate text-xs text-muted sm:block">
                      {order.email}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-muted md:table-cell">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="order-4 justify-self-end sm:order-none sm:px-4 sm:py-3">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="order-2 text-right text-espresso tabular-nums sm:order-none sm:px-4 sm:py-3">
                    {formatPrice(Number(order.total.toString()))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 100 ? (
            <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
              En yeni 100 sipariş gösteriliyor. Daha eskisi için arayın.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
