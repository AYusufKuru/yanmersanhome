"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/storefront/back-button";
import { parentPath } from "@/lib/back-path";

/**
 * The storefront back button. Product pages render their own (it falls back
 * to the product's category), so it is left out there.
 */
export function SiteBackButton() {
  const pathname = usePathname();
  // Same thresholds as the header: once it turns into a solid bar the button
  // must slide under it like the rest of the page.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    function sync() {
      const y = window.scrollY;
      setScrolled((current) => (current ? y > 8 : y > 56));
    }
    window.addEventListener("scroll", sync, { passive: true });
    const frame = requestAnimationFrame(sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", sync);
    };
  }, []);

  // Product pages render their own; the home page has nowhere to go back
  // to (the button would only sit on the hero).
  // The order result has no way back: it would only lead to an emptied
  // checkout.
  if (
    pathname === "/" ||
    pathname.startsWith("/urun/") ||
    /^\/siparis\/[^/]+\/odeme$/.test(pathname)
  ) {
    return null;
  }
  // A direct child of the store surface. At the top it sits above the
  // header's dark gradient (inline z-index: the surface's own rule puts its
  // children at 1), so it is not dimmed.
  return (
    <div style={{ zIndex: scrolled ? 1 : 41 }}>
      <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6">
        <BackButton fallback={parentPath(pathname)} />
      </div>
    </div>
  );
}

/** Admin panel: falls back to the parent admin page. */
export function AdminBackButton() {
  const pathname = usePathname();
  return (
    <div className="px-4 pt-4 sm:px-6 lg:px-8">
      <BackButton fallback={parentPath(pathname)} />
    </div>
  );
}
