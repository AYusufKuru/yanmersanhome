import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { PlusIcon, SearchIcon } from "@/components/admin/admin-icons";
import {
  FilterTabs,
  PageHeader,
  primaryButton,
  StockCount,
} from "@/components/admin/admin-ui";
import { productStatusLabel } from "@/lib/admin/labels";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Ürünler" };
export const instant = false;

const statusTone = {
  ACTIVE: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  DRAFT: "bg-stone-100 text-stone-600 ring-stone-200",
  ARCHIVED: "bg-stone-100 text-stone-500 ring-stone-200",
} as const;

const filters = [
  { id: "", label: "Tümü" },
  { id: "yayinda", label: "Yayında" },
  { id: "taslak", label: "Taslak" },
  { id: "arsiv", label: "Arşiv" },
  { id: "tukendi", label: "Stokta yok" },
] as const;

type FilterId = (typeof filters)[number]["id"];

const filterWhere: Record<FilterId, Prisma.ProductWhereInput> = {
  "": {},
  yayinda: { status: "ACTIVE" },
  taslak: { status: "DRAFT" },
  arsiv: { status: "ARCHIVED" },
  tukendi: { status: "ACTIVE", stock: { lt: 1 } },
};

type ProductsPageProps = {
  searchParams: Promise<{ durum?: string; q?: string }>;
};

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  await requireAdmin();
  const params = await searchParams;
  const filter: FilterId =
    filters.find((item) => item.id === params.durum)?.id ?? "";
  const query = (params.q ?? "").trim().slice(0, 80);
  const search: Prisma.ProductWhereInput = query
    ? {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { sku: { contains: query, mode: "insensitive" } },
        ],
      }
    : {};

  const [products, counts] = await Promise.all([
    prisma.product.findMany({
      where: { ...filterWhere[filter], ...search },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        sku: true,
        stock: true,
        status: true,
        price: true,
        category: { select: { name: true } },
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { url: true },
        },
      },
    }),
    Promise.all(
      filters.map((item) =>
        prisma.product.count({ where: { ...filterWhere[item.id], ...search } }),
      ),
    ),
  ]);

  const hrefFor = (id: string) => {
    const next = new URLSearchParams();
    if (id) next.set("durum", id);
    if (query) next.set("q", query);
    const qs = next.toString();
    return qs ? `/admin/urunler?${qs}` : "/admin/urunler";
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Ürünler"
        description="Fiyat, stok, görseller ve yayın durumu."
        actions={
          <Link href="/admin/urunler/yeni" className={primaryButton}>
            <PlusIcon className="h-4 w-4" />
            Yeni ürün
          </Link>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          label="Ürün durumu"
          current={filter}
          hrefFor={hrefFor}
          items={filters.map((item, index) => ({
            ...item,
            count: counts[index],
          }))}
        />
        <form action="/admin/urunler" className="relative lg:w-72">
          {filter ? <input type="hidden" name="durum" value={filter} /> : null}
          <label htmlFor="urun-ara" className="sr-only">
            Ürün ara
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="urun-ara"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Ürün adı veya stok kodu"
            className="h-10 w-full rounded-lg border border-line bg-card pr-3 pl-9 text-sm text-espresso outline-none placeholder:text-muted focus:border-coffee"
          />
        </form>
      </div>

      {products.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted">
          {query ? `“${query}” için ürün bulunamadı.` : "Bu süzgeçte ürün yok."}
        </p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="hidden border-b border-line bg-cream/40 text-xs text-muted sm:table-header-group">
              <tr>
                <th className="px-4 py-2.5 font-medium">Ürün</th>
                <th className="hidden px-4 py-2.5 font-medium md:table-cell">
                  Kategori
                </th>
                <th className="px-4 py-2.5 text-right font-medium">Fiyat</th>
                <th className="px-4 py-2.5 text-right font-medium">Stok</th>
                <th className="px-4 py-2.5 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((product) => {
                const image = product.images[0]?.url;
                return (
                  <tr
                    key={product.id}
                    className="relative grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-cream/40 sm:table-row sm:p-0"
                  >
                    <td className="sm:px-4 sm:py-2.5">
                      <span className="flex items-center gap-3">
                        {image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-10 w-10 shrink-0 rounded-md bg-cream object-cover"
                          />
                        ) : (
                          <span className="h-10 w-10 shrink-0 rounded-md bg-cream" />
                        )}
                        <span className="min-w-0">
                          <Link
                            href={`/admin/urunler/${product.id}`}
                            className="block truncate font-medium text-espresso before:absolute before:inset-0 before:content-['']"
                          >
                            {product.name}
                          </Link>
                          <span className="block truncate text-xs text-muted">
                            {product.sku}
                            <span className="md:hidden">
                              {" "}
                              · {product.category.name}
                            </span>
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="hidden px-4 py-2.5 text-muted md:table-cell">
                      {product.category.name}
                    </td>
                    <td className="text-right text-espresso tabular-nums sm:px-4 sm:py-2.5">
                      {formatPrice(Number(product.price.toString()))}
                    </td>
                    <td className="pl-[3.25rem] sm:px-4 sm:py-2.5 sm:text-right">
                      <StockCount stock={product.stock} />
                    </td>
                    <td className="justify-self-end sm:px-4 sm:py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${statusTone[product.status]}`}
                      >
                        {productStatusLabel[product.status]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
