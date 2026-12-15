"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { seller } from "@/lib/seller";
import { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  AccountIcon,
  CartIcon,
  ChevronRightIcon,
  CloseIcon,
  HeartIcon,
  PhoneIcon,
  SearchIcon,
} from "./icons";
import { Logo } from "./logo";

type MobileMenuProps = {
  categories: { slug: string; name: string }[];
  open: boolean;
  onClose: () => void;
  cartCount: number;
  wishlistCount: number;
  accountName?: string | null;
};

const helpLinks = [
  { href: "/iletisim", label: "İletişim" },
  { href: "/teslimat-iade", label: "Teslimat ve iade" },
  { href: "/hakkimizda", label: "Hakkımızda" },
];

export function MobileMenu({
  categories,
  open,
  onClose,
  cartCount,
  wishlistCount,
  accountName,
}: MobileMenuProps) {
  const pathname = usePathname();
  useEffect(() => {
    if (!open) {
      return;
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  // Only a click opens the menu, so it never renders on the server.
  if (!open) {
    return null;
  }

  const firstName = accountName?.trim().split(/\s+/)[0];

  return createPortal(
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Menü"
    >
      <button
        type="button"
        aria-label="Menüyü kapat"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-espresso/40 backdrop-blur-sm transition-opacity duration-300 starting:opacity-0 motion-reduce:transition-none"
      />

      <div className="absolute inset-y-0 right-0 flex w-full max-w-[26rem] flex-col overflow-y-auto overscroll-contain bg-background shadow-[-24px_0_60px_-30px_rgb(74_52_38/0.5)] transition-transform duration-300 ease-out starting:translate-x-full motion-reduce:transition-none">
        <div className="sticky top-0 z-10 flex items-center justify-between bg-background/90 px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md">
          <Link
            href="/"
            onClick={onClose}
            className="text-[1.05rem] text-espresso"
          >
            <Logo />
          </Link>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full bg-cream text-espresso transition-colors active:bg-line"
            onClick={onClose}
            aria-label="Menüyü kapat"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-6 px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Account first: on phones the header has no account icon. */}
          <Link
            href={accountName ? "/hesap" : "/hesap/giris"}
            onClick={onClose}
            className="group flex items-center gap-4 rounded-3xl bg-espresso p-4 text-background shadow-[0_18px_40px_-22px_rgb(74_52_38/0.8)] transition-transform active:scale-[0.98]"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-background/15">
              <AccountIcon className="h-6 w-6" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-medium">
                {firstName ? `Merhaba, ${firstName}` : "Giriş yap veya üye ol"}
              </span>
              <span className="block text-sm text-background/70">
                {accountName
                  ? "Siparişlerim, adreslerim, profilim"
                  : "Siparişlerini kolayca takip et"}
              </span>
            </span>
            <ChevronRightIcon className="h-5 w-5 shrink-0 text-background/70" />
          </Link>

          <div className="grid grid-cols-2 gap-3">
            <QuickTile
              href="/sepet"
              label="Sepetim"
              count={cartCount}
              onClick={onClose}
              icon={<CartIcon className="h-6 w-6" />}
            />
            <QuickTile
              href="/istek-listesi"
              label="İstek listem"
              count={wishlistCount}
              onClick={onClose}
              icon={
                <HeartIcon className="h-6 w-6" filled={wishlistCount > 0} />
              }
            />
          </div>

          <form action="/ara" onSubmit={onClose}>
            <label htmlFor="mobil-arama" className="sr-only">
              Ürün ara
            </label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-muted" />
              <input
                id="mobil-arama"
                name="q"
                type="search"
                placeholder="Ürün veya malzeme ara"
                className="search-field h-12 w-full appearance-none rounded-2xl border border-line bg-card pr-4 pl-11 text-base text-espresso outline-none placeholder:text-muted focus:border-latte"
              />
            </div>
          </form>

          <nav aria-label="Bölümler">
            <p className="mb-2 px-1 text-xs font-medium tracking-[0.14em] text-muted uppercase">
              Kategoriler
            </p>
            <ul className="overflow-hidden rounded-3xl border border-line bg-card">
              {categories.map((category) => {
                const href = `/kategori/${category.slug}`;
                const active =
                  pathname === href || pathname.startsWith(`${href}/`);

                return (
                  <li
                    key={category.slug}
                    className="border-b border-line last:border-b-0"
                  >
                    <Link
                      href={href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between gap-3 px-5 py-4 transition-colors active:bg-cream ${
                        active ? "bg-cream/70" : ""
                      }`}
                    >
                      <span className="font-display text-2xl leading-tight text-espresso">
                        {category.name}
                      </span>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream text-coffee">
                        <ChevronRightIcon className="h-4 w-4" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <nav aria-label="Yardım">
            <p className="mb-2 px-1 text-xs font-medium tracking-[0.14em] text-muted uppercase">
              Yardım
            </p>
            <ul className="grid">
              {helpLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-xl px-1 py-3 text-base text-espresso active:bg-cream"
                  >
                    {link.label}
                    <ChevronRightIcon className="h-4 w-4 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <a
            href={seller.phoneHref}
            className="mt-auto flex items-center gap-3 rounded-2xl border border-line bg-card p-3 text-espresso active:bg-cream"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cream text-coffee">
              <PhoneIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-muted">Bizi arayın</span>
              <span className="block text-base font-medium">
                {seller.phone}
              </span>
            </span>
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function QuickTile({
  href,
  label,
  count,
  icon,
  onClick,
}: {
  href: string;
  label: string;
  count: number;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={count > 0 ? `${label}, ${count} ürün` : label}
      className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3 text-espresso transition-transform active:scale-[0.98]"
    >
      <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cream text-coffee">
        {icon}
        {count > 0 ? (
          <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-coffee px-1 text-[11px] leading-none text-background ring-2 ring-card">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </span>
      <span className="text-sm font-medium">{label}</span>
    </Link>
  );
}
