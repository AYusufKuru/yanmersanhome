"use client";

import { useEffect, useRef, useState } from "react";

/** A review's customer photos: thumbnails that open in a modal on the page. */
export function ReviewPhotos({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const total = images.length;
  const open = index !== null;

  function show(next: number) {
    setIndex(next);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  useEffect(() => {
    if (!open) {
      return;
    }
    // The page behind a modal dialog would otherwise still scroll.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (total < 2) {
        return;
      }
      if (event.key === "ArrowLeft") {
        setIndex((value) => ((value ?? 0) - 1 + total) % total);
      } else if (event.key === "ArrowRight") {
        setIndex((value) => ((value ?? 0) + 1) % total);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, total]);

  const current = index === null ? null : images[index];

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        {images.map((src, position) => (
          <button
            key={src}
            type="button"
            onClick={() => show(position)}
            aria-label={`${name} tarafından paylaşılan fotoğraf ${position + 1}, büyüt`}
            className="cursor-zoom-in overflow-hidden rounded-xl focus-visible:ring-2 focus-visible:ring-[#3f2e27] focus-visible:outline-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={`${name} tarafından paylaşılan fotoğraf`}
              loading="lazy"
              className="h-16 w-16 object-cover lg:h-20 lg:w-20"
            />
          </button>
        ))}
      </div>
      <dialog
        ref={dialogRef}
        aria-label={`${name} tarafından paylaşılan fotoğraflar`}
        onClose={() => setIndex(null)}
        onClick={(event) => {
          // A click on the dimmed backdrop (the dialog itself) closes it.
          if (event.target === event.currentTarget) {
            close();
          }
        }}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/80"
      >
        {current ? (
          <div
            className="relative flex h-full w-full items-center justify-center p-4 lg:p-10"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                close();
              }
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current}
              alt={`${name} tarafından paylaşılan fotoğraf ${(index ?? 0) + 1}`}
              className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
            />
            <button
              type="button"
              onClick={close}
              aria-label="Kapat"
              className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-2xl leading-none text-white hover:bg-black/80"
            >
              ×
            </button>
            {total > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Önceki fotoğraf"
                  onClick={() =>
                    setIndex((value) => ((value ?? 0) - 1 + total) % total)
                  }
                  className="absolute top-1/2 left-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-2xl text-white hover:bg-black/80 lg:left-6"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Sonraki fotoğraf"
                  onClick={() =>
                    setIndex((value) => ((value ?? 0) + 1) % total)
                  }
                  className="absolute top-1/2 right-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-2xl text-white hover:bg-black/80 lg:right-6"
                >
                  ›
                </button>
                <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs tracking-[0.14em] text-white">
                  {(index ?? 0) + 1} / {total}
                </p>
              </>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
