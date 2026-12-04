"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CartView } from "@/lib/cart-view";
import { CartDrawer } from "./cart-drawer";
import {
  AccountIcon,
  CartIcon,
  CloseIcon,
  HeartIcon,
  MenuIcon,
  SearchIcon,
  ShieldIcon,
  ShippingIcon,
} from "./icons";
import { MobileMenu } from "./mobile-menu";

type HeaderCategory = {
  slug: string;
  name: string;
};

function shippingLine(limit: number | null) {
  const amount =
    limit && limit > 0
      ? new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(
          limit,
        )
      : "1500";
  return `${amount} TL Üzeri Alışverişlerde Ücretsiz Kargo`;
}

function ProductBar({
  categories,
  cart,
  wishlistCount,
  accountName,
  freeShippingLimit,
}: {
  categories: HeaderCategory[];
  cart: CartView;
  wishlistCount: number;
  accountName?: string | null;
  freeShippingLimit: number | null;
}) {
  const pathname = usePathname();
  const searchRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const iconButton =
    "grid h-10 w-10 shrink-0 place-items-center rounded-full text-espresso";

  useEffect(() => {
    if (!searchOpen) {
      return;
    }
    searchRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    setSearchOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="border-b border-[#efe6da] bg-white">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-[#efe6da] px-3 py-2 text-[11px] text-[#5c4636] sm:text-xs">
        <span className="inline-flex items-center gap-1.5">
          <ShippingIcon className="h-3.5 w-3.5" />
          {shippingLine(freeShippingLimit)}
        </span>
        <span className="hidden h-3 w-px bg-[#e5d8c8] sm:block" aria-hidden />
        <span className="inline-flex items-center gap-1.5">
          <ShieldIcon className="h-3.5 w-3.5" />
          Güvenli Alışveriş
        </span>
      </div>
      <div className="relative mx-auto flex h-16 max-w-6xl items-center px-3 sm:px-5">
        <button
          type="button"
          className="grid h-10 w-10 place-items-center text-espresso"
          aria-label="Menüyü aç"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <MenuIcon className="h-5 w-5" />
        </button>
        <Link
          href="/"
          className="font-display absolute left-1/2 -translate-x-1/2 text-lg tracking-tight text-espresso sm:text-[1.35rem]"
        >
          Yanmersan
          <span className="relative inline-block">
            <svg
              viewBox="0 0 24 10"
              aria-hidden="true"
              className="absolute -top-2.5 left-1/2 h-2.5 w-4 -translate-x-1/2"
            >
              <path
                d="M2 9 12 1.5 22 9"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            Home
          </span>
        </Link>
        <div className="relative ml-auto flex items-center">
          <form
            action="/ara"
            className={`absolute top-1/2 right-full mr-1 -translate-y-1/2 overflow-hidden rounded-full border border-line bg-white transition-[width,opacity] duration-300 ${
              searchOpen
                ? "w-40 opacity-100 sm:w-64"
                : "pointer-events-none w-0 opacity-0"
            }`}
            aria-hidden={!searchOpen}
          >
            <label htmlFor="urun-arama" className="sr-only">
              Ürün ara
            </label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-espresso" />
              <input
                ref={searchRef}
                id="urun-arama"
                name="q"
                type="search"
                placeholder="Ara"
                tabIndex={searchOpen ? 0 : -1}
                className="search-field h-10 w-full appearance-none rounded-full border-0 bg-white pr-3 pl-9 text-sm text-espresso outline-none placeholder:text-muted"
              />
            </div>
          </form>
          <button
            type="button"
            className={iconButton}
            aria-label={searchOpen ? "Aramayı kapat" : "Ara"}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
          >
            {searchOpen ? (
              <CloseIcon className="h-5 w-5" />
            ) : (
              <SearchIcon className="h-5 w-5" />
            )}
          </button>
          <Link
            href="/istek-listesi"
            aria-label={
              wishlistCount > 0
                ? `İstek listesi, ${wishlistCount} ürün`
                : "İstek listesi"
            }
            className={`${iconButton} relative`}
          >
            <HeartIcon className="h-5 w-5" filled={wishlistCount > 0} />
          </Link>
          <Link
            href="/hesap"
            aria-label={accountName ? `Hesap, ${accountName}` : "Hesap"}
            className={iconButton}
          >
            <AccountIcon className="h-5 w-5" />
          </Link>
          <button
            type="button"
            className={`${iconButton} relative`}
            aria-label={
              cart.count > 0 ? `Sepet, ${cart.count} ürün` : "Sepet"
            }
            onClick={() =>
              window.dispatchEvent(new Event("yanmersan:open-cart"))
            }
          >
            <CartIcon className="h-5 w-5" />
            {cart.count > 0 ? (
              <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#c23b3b] px-1 text-[10px] leading-none text-white">
                {cart.count > 9 ? "9+" : cart.count}
              </span>
            ) : null}
          </button>
        </div>
      </div>
      <CartDrawer cart={cart} />
      <MobileMenu
        categories={categories}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />
    </header>
  );
}

export function Header({
  categories,
  cart,
  wishlistCount,
  accountName,
  freeShippingLimit = null,
}: {
  categories: HeaderCategory[];
  cart: CartView;
  wishlistCount: number;
  accountName?: string | null;
  freeShippingLimit?: number | null;
}) {
  const pathname = usePathname();
  const searchRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const onProduct = pathname.startsWith("/urun/");
  const iconButton = `grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors duration-500 motion-reduce:transition-none ${
    scrolled ? "text-espresso" : "text-white"
  }`;

  useEffect(() => {
    if (!searchOpen) {
      return;
    }

    searchRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen]);

  useEffect(() => {
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    function sync() {
      const y = window.scrollY;
      setScrolled((current) => (current ? y > 8 : y > 56));
    }

    sync();
    const frame = requestAnimationFrame(sync);
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", sync);
    };
  }, [pathname]);

  if (onProduct) {
    return (
      <ProductBar
        categories={categories}
        cart={cart}
        wishlistCount={wishlistCount}
        accountName={accountName}
        freeShippingLimit={freeShippingLimit}
      />
    );
  }

  return (
    <header>
      <div
        aria-hidden
        className={`header-scrim pointer-events-none absolute inset-x-0 top-0 h-44 transition-opacity duration-500 ease-out motion-reduce:transition-none ${
          scrolled ? "opacity-0" : "opacity-100"
        }`}
      />
      <div
        className={`relative z-10 mx-auto transition-[max-width,padding] duration-500 ease-out motion-reduce:transition-none ${
          scrolled
            ? "max-w-6xl px-3 pt-3 pb-2 sm:px-5 sm:pt-4"
            : "max-w-[100vw] px-3 pt-0 pb-0 sm:px-6"
        }`}
      >
        <div
          className={`@container relative flex items-center border transition-all duration-500 ease-out motion-reduce:transition-none ${
            scrolled
              ? "h-14 rounded-full border-white/80 bg-card/92 px-1.5 shadow-[0_12px_40px_-16px_rgb(74_52_38/0.45)] backdrop-blur-xl sm:h-16 sm:px-2.5"
              : "h-16 rounded-none border-transparent bg-transparent px-1 shadow-none sm:h-[4.75rem] sm:px-2"
          }`}
        >
          <Link
            href="/"
            className={`font-display shrink-0 px-2.5 text-lg tracking-tight transition-colors duration-500 sm:px-3 sm:text-[1.35rem] motion-reduce:transition-none ${
              searchOpen ? "hidden sm:inline" : ""
            } ${scrolled ? "text-espresso" : "text-white"}`}
          >
            Yanmersanhome
          </Link>

          <nav
            className="absolute top-1/2 left-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 lg:flex"
            aria-label="Bölümler"
          >
            {categories.map((category) => {
              const href = `/kategori/${category.slug}`;
              const active =
                pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={category.slug}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-2 text-base tracking-[0.01em] transition-colors duration-500 motion-reduce:transition-none ${
                    scrolled
                      ? active
                        ? "bg-cream text-espresso"
                        : "text-espresso/75 hover:bg-cream/80 hover:text-espresso"
                      : active
                        ? "bg-white/15 text-white"
                        : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {category.name}
                </Link>
              );
            })}
          </nav>

          <div className="relative z-10 ml-auto flex items-center gap-1 sm:gap-2">
            <form
              action="/ara"
              className={`absolute top-1/2 right-full mr-1 -translate-y-1/2 overflow-hidden rounded-full bg-white transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none sm:mr-2 ${
                searchOpen
                  ? "w-48 opacity-100 sm:w-72 lg:w-[min(18rem,calc(50cqw-21rem))]"
                  : "pointer-events-none w-0 opacity-0"
              }`}
              aria-hidden={!searchOpen}
            >
              <label htmlFor="arama" className="sr-only">
                Ürün ara
              </label>
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-espresso" />
                <input
                  ref={searchRef}
                  id="arama"
                  name="q"
                  type="search"
                  placeholder="Ara"
                  tabIndex={searchOpen ? 0 : -1}
                  className="search-field h-10 w-full appearance-none rounded-full border-0 bg-white pr-4 pl-9 text-sm text-espresso outline-none placeholder:text-muted"
                />
              </div>
            </form>
            <button
              type="button"
              className={iconButton}
              aria-label={searchOpen ? "Aramayı kapat" : "Ara"}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((open) => !open)}
            >
              {searchOpen ? (
                <CloseIcon className="h-6 w-6" />
              ) : (
                <SearchIcon className="h-6 w-6" />
              )}
            </button>
            <Link
              href="/istek-listesi"
              aria-label={
                wishlistCount > 0
                  ? `İstek listesi, ${wishlistCount} ürün`
                  : "İstek listesi"
              }
              className={`${iconButton} relative`}
            >
              <HeartIcon className="h-6 w-6" filled={wishlistCount > 0} />
              {wishlistCount > 0 ? (
                <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-coffee px-1 text-[10px] leading-none text-background">
                  {wishlistCount > 9 ? "9+" : wishlistCount}
                </span>
              ) : null}
            </Link>
            <Link
              href="/hesap"
              aria-label={accountName ? `Hesap, ${accountName}` : "Hesap"}
              className={iconButton}
            >
              <AccountIcon className="h-6 w-6" />
            </Link>
            <button
              type="button"
              className={`${iconButton} lg:hidden`}
              aria-label="Menüyü aç"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
      <CartDrawer cart={cart} />
      <MobileMenu
        categories={categories}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />
    </header>
  );
}
