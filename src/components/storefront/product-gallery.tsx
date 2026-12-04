"use client";

import { useState, type ReactNode } from "react";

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

  function step(delta: number) {
    if (total < 2) {
      return;
    }
    setIndex((value) => (value + delta + total) % total);
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl bg-[#f3ece3] lg:rounded-2xl">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.url}
            alt={current.alt || name}
            className="aspect-[3/4] w-full object-contain lg:aspect-[5/4] lg:object-cover"
          />
        ) : (
          <div className="aspect-[3/4] w-full lg:aspect-[5/4]" />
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
                  onClick={() => setIndex(frame)}
                  className={`h-14 w-14 overflow-hidden rounded-lg bg-[#f3ece3] lg:h-[4.5rem] lg:w-[4.5rem] lg:rounded-xl ${
                    selected ? "ring-2 ring-espresso ring-offset-2" : ""
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
