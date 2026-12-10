"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnalyticsScripts } from "@/components/storefront/analytics-scripts";
import {
  analyticsConfigured,
  consentCookieName,
  type ConsentChoice,
} from "@/lib/analytics";

const year = 60 * 60 * 24 * 180;

// Order and password-reset URLs carry a secret token. Analytics must never load
// on them, nor later in the same document: once loaded, GA/Meta also record
// back/forward navigation, which could land on a token URL. Links into these
// routes open with a full page load, so a document that loaded analytics never
// navigates to them client-side.
const tokenRoute = /^\/(siparis|hesap\/sifre)\/[^/]+/;
let visitedTokenRoute = false;

function analyticsAllowedOn(pathname: string) {
  const onTokenRoute = tokenRoute.test(pathname);
  if (typeof window === "undefined") {
    // Server render: no per-document memory (module state is shared).
    return !onTokenRoute;
  }
  if (onTokenRoute) {
    visitedTokenRoute = true;
  }
  return !visitedTokenRoute;
}

function writeConsent(choice: ConsentChoice) {
  document.cookie = `${consentCookieName}=${choice}; Path=/; Max-Age=${year}; SameSite=Lax`;
}

/**
 * Withdraws the stored choice and reloads, so loaded analytics are dropped and
 * the consent notice asks again. Withdrawing must be as easy as giving consent.
 */
export function ConsentReset({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        document.cookie = `${consentCookieName}=; Path=/; Max-Age=0; SameSite=Lax`;
        window.location.reload();
      }}
    >
      Çerez tercihi
    </button>
  );
}

export function CookieConsent({ initial }: { initial: ConsentChoice | null }) {
  const [choice, setChoice] = useState<ConsentChoice | null>(initial);
  const configured = analyticsConfigured();
  const allowed = analyticsAllowedOn(usePathname());
  const banner = useRef<HTMLDivElement>(null);
  const open = choice === null;

  // The notice must not sit on top of page buttons (cart bar, rails, the
  // footer): reserve its height at the bottom of the page while it shows.
  useEffect(() => {
    const node = banner.current;
    if (!open || !node) {
      return;
    }
    const reserve = () => {
      document.body.style.paddingBottom = `${node.offsetHeight}px`;
    };
    reserve();
    const observer = new ResizeObserver(reserve);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.body.style.paddingBottom = "";
    };
  }, [open]);

  function choose(next: ConsentChoice) {
    writeConsent(next);
    setChoice(next);
  }

  return (
    <>
      <AnalyticsScripts enabled={allowed && choice === "all"} />
      {open ? (
        <div
          ref={banner}
          role="region"
          aria-label="Çerez izni"
          className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-card px-4 py-3 shadow-lg sm:py-4"
        >
          <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
            <p className="text-xs leading-5 text-muted sm:text-sm sm:leading-6">
              Zorunlu çerezler sepet ve oturum içindir. Analitik ve reklam
              çerezleri yalnızca izin verirseniz açılır. Ayrıntılar{" "}
              <Link href="/gizlilik" className="text-coffee underline">
                gizlilik politikasında
              </Link>
              .
              {configured
                ? ""
                : " Ölçüm kimliği bağlı değil; izin verseniz de dış istek gitmez."}
            </p>
            <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={() => choose("necessary")}
                className="inline-flex h-11 items-center justify-center rounded-full border border-line px-4 text-sm text-espresso"
              >
                Yalnızca zorunlu
              </button>
              <button
                type="button"
                onClick={() => choose("all")}
                className="inline-flex h-11 items-center justify-center rounded-full bg-coffee px-4 text-sm text-background"
              >
                Analitik ve reklam
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
