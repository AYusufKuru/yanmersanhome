import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeftIcon } from "@/components/admin/admin-icons";
import { orderStatusLabel } from "@/lib/order-status";

/** Plain, consistent page header for every admin screen. */
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="mb-6 sm:mb-8">
      {back ? (
        <Link
          href={back.href}
          className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-espresso"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight text-espresso">
            {title}
          </h1>
          {description ? (
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </header>
  );
}

/** White surface with a hairline border; the only card style in the panel. */
export function Panel({
  title,
  action,
  children,
  className = "",
  flush = false,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section
      className={`rounded-xl border border-line bg-card ${flush ? "" : "p-4 sm:p-5"} ${className}`}
    >
      {title ? (
        <div
          className={`flex items-center justify-between gap-3 ${flush ? "border-b border-line px-4 py-3 sm:px-5" : "mb-4"}`}
        >
          <h2 className="text-sm font-semibold text-espresso">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export const primaryButton =
  "inline-flex h-10 items-center gap-1.5 rounded-lg bg-espresso px-4 text-sm font-medium text-background transition hover:bg-coffee";

export const secondaryButton =
  "inline-flex h-10 items-center gap-1.5 rounded-lg border border-line bg-card px-4 text-sm text-espresso transition hover:border-coffee/40";

const orderTone: Record<keyof typeof orderStatusLabel, string> = {
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  PAID: "bg-sky-50 text-sky-800 ring-sky-200",
  PREPARING: "bg-violet-50 text-violet-800 ring-violet-200",
  SHIPPED: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  DELIVERED: "bg-stone-100 text-stone-700 ring-stone-200",
  CANCELLED: "bg-rose-50 text-rose-700 ring-rose-200",
  REFUNDED: "bg-stone-100 text-stone-600 ring-stone-200",
};

export function OrderStatusBadge({
  status,
}: {
  status: keyof typeof orderStatusLabel;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 font-sans text-xs font-medium tracking-normal whitespace-nowrap ring-1 ring-inset ${orderTone[status]}`}
    >
      {orderStatusLabel[status]}
    </span>
  );
}

/** Segmented filter links that keep other query values (e.g. search). */
export function FilterTabs({
  items,
  current,
  hrefFor,
  label,
}: {
  items: readonly { id: string; label: string; count?: number }[];
  current: string;
  hrefFor: (id: string) => string;
  label: string;
}) {
  return (
    <nav
      aria-label={label}
      className="flex gap-1 overflow-x-auto rounded-lg border border-line bg-card p-1"
    >
      {items.map((item) => {
        const active = item.id === current;
        return (
          <Link
            key={item.id || "all"}
            href={hrefFor(item.id)}
            aria-current={active ? "page" : undefined}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm transition ${
              active
                ? "bg-espresso text-background"
                : "text-muted hover:bg-cream hover:text-espresso"
            }`}
          >
            {item.label}
            {item.count !== undefined ? (
              <span
                className={`text-xs tabular-nums ${active ? "text-background/70" : "text-muted/80"}`}
              >
                {item.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function StockCount({ stock }: { stock: number }) {
  return stock < 1 ? (
    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-rose-200 ring-inset">
      Tükendi
    </span>
  ) : (
    <span className="text-sm text-espresso tabular-nums">{stock} adet</span>
  );
}
