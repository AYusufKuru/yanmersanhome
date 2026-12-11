import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { orderStatusLabel } from "@/lib/order-status";

type Status = keyof typeof orderStatusLabel;

export type AccountOrder = {
  id: string;
  number: string;
  status: Status;
  statusLabel: string;
  total: { toString(): string };
  date: string;
  items: {
    name: string;
    quantity: number;
    image: string | null;
    imageAlt: string;
  }[];
};

const statusTone: Record<Status, string> = {
  PENDING: "bg-cream text-coffee",
  PAID: "bg-cream text-coffee",
  PREPARING: "bg-cream text-coffee",
  SHIPPED: "bg-warning/15 text-warning",
  DELIVERED: "bg-success/15 text-success",
  CANCELLED: "bg-danger/10 text-danger",
  REFUNDED: "bg-danger/10 text-danger",
};

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M5.5 8h13l-1 12h-11l-1-12Zm3.5 0V6.5a3 3 0 0 1 6 0V8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="m9 6 6 6-6 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Thumbs({ items }: { items: AccountOrder["items"] }) {
  const shown = items.slice(0, 3);
  return (
    <div className="flex shrink-0 -space-x-3">
      {shown.map((item, index) =>
        item.image ? (
          <span
            key={index}
            className={`relative h-12 w-12 overflow-hidden rounded-xl border-2 border-card bg-cream ${index > 0 ? "hidden sm:block" : ""}`}
          >
            <Image
              src={item.image}
              alt={item.imageAlt}
              fill
              sizes="48px"
              className="object-cover"
            />
          </span>
        ) : (
          <span
            key={index}
            className={`h-12 w-12 place-items-center rounded-xl border-2 border-card bg-cream text-coffee ${index > 0 ? "hidden sm:grid" : "grid"}`}
          >
            <BagIcon />
          </span>
        ),
      )}
    </div>
  );
}

/** The customer's orders as cards: products, status, total. */
export function AccountOrders({ orders }: { orders: AccountOrder[] }) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl text-espresso">Siparişler</h2>
        {orders.length > 0 ? (
          <p className="text-sm text-espresso/60">{orders.length} sipariş</p>
        ) : null}
      </div>

      {orders.length > 0 ? (
        <ul className="mt-5 space-y-3">
          {orders.map((order) => {
            const count = order.items.reduce(
              (sum, item) => sum + item.quantity,
              0,
            );
            const first = order.items[0]?.name ?? "Sipariş";
            const more = order.items.length - 1;
            return (
              <li key={order.id}>
                <Link
                  href={`/hesap/siparisler/${order.id}`}
                  className="group flex items-center gap-3 rounded-3xl border border-line bg-card p-4 sm:gap-4 transition hover:border-coffee/40 hover:shadow-[0_18px_40px_-28px_rgba(74,52,38,0.7)] sm:p-5"
                >
                  <Thumbs items={order.items} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="font-display text-lg leading-6 whitespace-nowrap text-espresso">
                        {order.number}
                      </p>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[order.status]}`}
                      >
                        {order.statusLabel}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm text-espresso/75">
                      {first}
                      {more > 0 ? ` ve ${more} ürün daha` : ""}
                    </p>
                    <div className="mt-1 flex items-baseline justify-between gap-3">
                      <p className="text-xs whitespace-nowrap text-espresso/55">
                        {order.date} · {count} adet
                      </p>
                      <p className="font-display text-base text-espresso sm:hidden">
                        {formatPrice(Number(order.total.toString()))}
                      </p>
                    </div>
                  </div>
                  <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <p className="font-display hidden text-lg text-espresso sm:block">
                      {formatPrice(Number(order.total.toString()))}
                    </p>
                    <span className="hidden text-espresso/40 transition sm:inline group-hover:translate-x-0.5 group-hover:text-coffee">
                      <ChevronIcon />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-5 flex flex-col items-center rounded-3xl border border-dashed border-line px-6 py-10 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-cream text-coffee">
            <BagIcon />
          </span>
          <p className="mt-3 text-base text-espresso">Henüz siparişiniz yok.</p>
          <Link
            href="/"
            className="mt-4 inline-flex h-10 items-center rounded-full bg-coffee px-5 text-sm text-background transition hover:bg-espresso"
          >
            Alışverişe başla
          </Link>
        </div>
      )}
    </>
  );
}
