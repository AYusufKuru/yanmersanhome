"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import {
  BellIcon,
  ChatIcon,
  GridIcon,
  HomeIcon,
  OfferIcon,
  ReceiptIcon,
  TagIcon,
  TicketIcon,
  TruckIcon,
} from "@/components/admin/admin-icons";

export type AdminNavCounts = {
  /** Paid or preparing: orders that need work. */
  toShip: number;
  /** Waiting "Gelince haber ver" sign-ups. */
  stockAlerts: number;
  /** Questions the store has not answered yet. */
  openQuestions: number;
};

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  count?: number;
};

function groups(
  counts: AdminNavCounts,
): { label?: string; items: NavItem[] }[] {
  return [
    {
      items: [
        { href: "/admin", label: "Genel bakış", icon: <HomeIcon /> },
        {
          href: "/admin/siparisler",
          label: "Siparişler",
          icon: <ReceiptIcon />,
          count: counts.toShip,
        },
      ],
    },
    {
      label: "Katalog",
      items: [
        { href: "/admin/urunler", label: "Ürünler", icon: <TagIcon /> },
        {
          href: "/admin/kategoriler",
          label: "Kategoriler",
          icon: <GridIcon />,
        },
        {
          href: "/admin/stok-bildirimleri",
          label: "Stok bildirimleri",
          icon: <BellIcon />,
          count: counts.stockAlerts,
        },
        {
          href: "/admin/yorumlar",
          label: "Yorumlar ve sorular",
          icon: <ChatIcon />,
          count: counts.openQuestions,
        },
      ],
    },
    {
      label: "İndirimler",
      items: [
        { href: "/admin/teklifler", label: "Teklifler", icon: <OfferIcon /> },
        { href: "/admin/kuponlar", label: "Kuponlar", icon: <TicketIcon /> },
      ],
    },
    {
      label: "Mağaza",
      items: [
        {
          href: "/admin/ayarlar",
          label: "Kargo ayarları",
          icon: <TruckIcon />,
        },
      ],
    },
  ];
}

function isActive(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop: grouped vertical list. Phones: one scrolling row of tabs. */
export function AdminNav({
  counts,
  variant,
}: {
  counts: AdminNavCounts;
  variant: "sidebar" | "bar";
}) {
  const pathname = usePathname();
  const navGroups = groups(counts);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // Phones: keep the current section visible in the scrolling tab row.
    barRef.current
      ?.querySelector<HTMLElement>("[aria-current=page]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  if (variant === "bar") {
    return (
      <nav
        ref={barRef}
        aria-label="Yönetim"
        className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2"
      >
        {navGroups
          .flatMap((group) => group.items)
          .map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm ${
                  active
                    ? "bg-espresso text-background"
                    : "text-muted hover:bg-cream hover:text-espresso"
                }`}
              >
                {item.icon}
                {item.label}
                {item.count ? (
                  <span
                    className={`rounded-full px-1.5 text-xs tabular-nums ${active ? "bg-background/20" : "bg-cream text-espresso"}`}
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

  return (
    <nav aria-label="Yönetim" className="flex flex-col gap-5">
      {navGroups.map((group, index) => (
        <div key={group.label ?? index}>
          {group.label ? (
            <p className="mb-1.5 px-3 text-[11px] font-medium tracking-[0.12em] text-muted/80 uppercase">
              {group.label}
            </p>
          ) : null}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition ${
                      active
                        ? "bg-card font-medium text-espresso shadow-[0_1px_2px_rgb(74_52_38/0.08)] ring-1 ring-line"
                        : "text-muted hover:bg-card/60 hover:text-espresso"
                    }`}
                  >
                    <span className={active ? "text-coffee" : ""}>
                      {item.icon}
                    </span>
                    <span className="flex-1">{item.label}</span>
                    {item.count ? (
                      <span className="rounded-full bg-espresso px-1.5 py-px text-[11px] text-background tabular-nums">
                        {item.count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
