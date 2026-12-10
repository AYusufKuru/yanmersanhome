"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type GalleryImage = {
  url: string;
  alt: string;
};

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 lg:h-5 lg:w-5">
      <path
        d={direction === "left" ? "M14 6 8 12l6 6" : "M10 6l6 6-6 6"}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProductGallery({
  images,
  name,
  wishlist,
}: {
  images: GalleryImage[];
  name: string;
  wishlist?: ReactNode;
}) {
  const frames = images.filter((image) => image.url);
  const [index, setIndex] = useState(0);
  const current = frames[Math.min(index, Math.max(frames.length - 1, 0))];
  const total = frames.length;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [viewing, setViewing] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  function step(delta: number) {
    if (total < 2) {
      return;
    }
    setZoom(null);
    setIndex((value) => (value + delta + total) % total);
  }

  function openViewer() {
    setZoom(null);
    setViewing(true);
    dialogRef.current?.showModal();
  }

  function closeViewer() {
    dialogRef.current?.close();
  }

  useEffect(() => {
    if (!viewing) {
      return;
    }
    // The page behind a modal dialog would otherwise still scroll.
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") {
        step(-1);
      } else if (event.key === "ArrowRight") {
        step(1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
    // step only reads total, which is fixed for this gallery.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewing]);

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl bg-[#f3ece3] lg:rounded-2xl">
        {current ? (
          <button
            type="button"
            onClick={openViewer}
            aria-label={`${name}, görseli büyüt`}
            className="block w-full cursor-zoom-in"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.url}
              alt={current.alt || name}
              // Largest element on the product page (LCP): fetch it first.
              fetchPriority="high"
              className="aspect-square w-full object-cover lg:aspect-[5/4]"
            />
          </button>
        ) : (
          <div className="aspect-square w-full lg:aspect-[5/4]" />
        )}
        {wishlist ? (
          <div className="absolute top-1.5 right-1.5 lg:top-3 lg:right-3">{wishlist}</div>
        ) : null}
        {total > 1 ? (
          <>
            <button
              type="button"
              aria-label="Önceki görsel"
              onClick={() => step(-1)}
              className="absolute top-1/2 left-1.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-espresso shadow-sm lg:left-3 lg:h-9 lg:w-9"
            >
              <Chevron direction="left" />
            </button>
            <button
              type="button"
              aria-label="Sonraki görsel"
              onClick={() => step(1)}
              className="absolute top-1/2 right-1.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-espresso shadow-sm lg:right-3 lg:h-9 lg:w-9"
            >
              <Chevron direction="right" />
            </button>
          </>
        ) : null}
      </div>
      {total > 1 ? (
        <ul className="mt-2 flex gap-1.5 overflow-x-auto pb-1 lg:mt-3 lg:gap-3">
          {frames.map((image, frame) => {
            const selected = frame === index;
            return (
              <li key={`${image.url}-${frame}`} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${name}, görsel ${frame + 1}`}
                  onClick={() => {
                    setZoom(null);
                    setIndex(frame);
                  }}
                  className={`h-14 w-14 overflow-hidden rounded-lg bg-[#f3ece3] lg:h-[4.5rem] lg:w-[4.5rem] lg:rounded-xl ${
                    selected ? "ring-2 ring-espresso ring-offset-2" : ""
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <dialog
        ref={dialogRef}
        aria-label={`${name} görselleri`}
        onClose={() => {
          setViewing(false);
          setZoom(null);
        }}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-[#1c120c] p-0 text-white backdrop:bg-[#1c120c]"
      >
        {viewing && current ? (
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
            <button
              type="button"
              onClick={(event) => {
                if (zoom) {
                  setZoom(null);
                  return;
                }
                const box = event.currentTarget.getBoundingClientRect();
                setZoom({
                  x: ((event.clientX - box.left) / box.width) * 100,
                  y: ((event.clientY - box.top) / box.height) * 100,
                });
              }}
              aria-label={zoom ? "Uzaklaştır" : "Yakınlaştır"}
              className={`flex h-full w-full items-center justify-center ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.url}
                alt={current.alt || name}
                className="max-h-full max-w-full object-contain transition-transform duration-300 ease-out motion-reduce:transition-none"
                style={
                  zoom
                    ? {
                        transform: "scale(2)",
                        transformOrigin: `${zoom.x}% ${zoom.y}%`,
                      }
                    : undefined
                }
              />
            </button>
            <button
              type="button"
              onClick={closeViewer}
              aria-label="Kapat"
              className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-black/55 text-2xl leading-none text-white hover:bg-black/75"
            >
              ×
            </button>
            {total > 1 ? (
              <>
                <button
                  type="button"
                  aria-label="Önceki görsel"
                  onClick={() => step(-1)}
                  className="absolute top-1/2 left-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75 lg:left-6"
                >
                  <Chevron direction="left" />
                </button>
                <button
                  type="button"
                  aria-label="Sonraki görsel"
                  onClick={() => step(1)}
                  className="absolute top-1/2 right-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75 lg:right-6"
                >
                  <Chevron direction="right" />
                </button>
                <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs tracking-[0.14em]">
                  {index + 1} / {total}
                </p>
              </>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
