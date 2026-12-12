"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { whatsappLink } from "@/lib/seller";

const noSubscription = () => () => {};

/**
 * Floating WhatsApp shortcut, bottom-left so it never meets the cart button.
 * It moves above the cookie banner and steps aside for the phone buy bar.
 */
export function WhatsAppButton() {
  const [lifted, setLifted] = useState(false);
  const [hidden, setHidden] = useState(false);
  // True only in the browser, so the portal never renders on the server.
  const mounted = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  useEffect(() => {
    const update = () => {
      setHidden(document.querySelector("[data-sticky-buy]") !== null);
      const banner = document.querySelector('[aria-label="Çerez izni"]');
      if (!banner) {
        setLifted(false);
        return;
      }
      const rect = banner.getBoundingClientRect();
      setLifted(
        rect.top < window.innerHeight - 8 &&
          rect.bottom > window.innerHeight - 140,
      );
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  if (!mounted) {
    return null;
  }
  // Portalled to <body>: the store wrapper creates a containing block that
  // would otherwise pin this "fixed" button to the page bottom.
  return createPortal(
    <a
      href={whatsappLink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp ile yazın"
      title="WhatsApp ile yazın"
      className={`fixed left-4 z-40 grid h-12 w-12 place-items-center sm:h-14 sm:w-14 rounded-full bg-[#25d366] text-white shadow-[0_0_0_3px_#fbf6ef,0_14px_34px_-10px_rgb(28_16_10/0.55)] transition-[transform,opacity,bottom] duration-300 ease-out hover:scale-105 motion-reduce:transition-none sm:left-6 ${
        lifted
          ? "bottom-48 sm:bottom-28"
          : "bottom-[max(1.25rem,env(safe-area-inset-bottom))] lg:bottom-6"
      } ${hidden ? "pointer-events-none translate-y-4 scale-90 opacity-0" : ""}`}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : undefined}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6 sm:h-7 sm:w-7">
        <path
          d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M9.1 7.9c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.1.3 0 .5.6 1.1 1.5 2 2.7 2.6.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.3.3.3.5v.5c0 .6-.5 1.1-1.1 1.3-.8.2-2.2.1-4-1.2-1.7-1.2-2.8-2.9-3-4-.1-.8 0-1.5.3-2Z"
          fill="currentColor"
        />
      </svg>
    </a>,
    document.body,
  );
}
