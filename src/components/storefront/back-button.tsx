"use client";

import { useRouter } from "next/navigation";

export function BackButton({ fallback }: { fallback: string }) {
  const router = useRouter();

  function goBack() {
    const before = window.location.href;
    let left = false;
    function markLeft() {
      left = true;
    }
    window.addEventListener("popstate", markLeft, { once: true });
    router.back();
    window.setTimeout(() => {
      window.removeEventListener("popstate", markLeft);
      if (!left && window.location.href === before) {
        router.push(fallback);
      }
    }, 250);
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-espresso pr-4 pl-1.5 text-sm text-[#fbf6ef] shadow-[0_12px_28px_-14px_rgb(42_28_20/0.85)] transition hover:bg-[#3a281d]"
    >
      <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path
            d="M15 5.5 8.5 12 15 18.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      Geri
    </button>
  );
}
