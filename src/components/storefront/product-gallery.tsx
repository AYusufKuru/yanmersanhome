"use client";

import { useState, type ReactNode } from "react";

type GalleryImage = {
  url: string;
  alt: string;
};

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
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
      <div className="relative overflow-hidden rounded-2xl bg-[#f3ece3]">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.url}
            alt={current.alt || name}
            className="aspect-[5/4] w-full object-cover"
          />
        ) : (
          <div className="aspect-[5/4] w-full" />
        )}
        {wishlist ? (
          <div className="absolute top-3 right-3">{wishlist}</div>
        ) : null}
        {total > 1 ? (
          <>
            <button
              type="button"
              aria-label="Önceki görsel"
              onClick={() => step(-1)}
              className="absolute top-1/2 left-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-espresso shadow-sm"
            >
              <Chevron direction="left" />
            </button>
            <button
              type="button"
              aria-label="Sonraki görsel"
              onClick={() => step(1)}
              className="absolute top-1/2 right-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-espresso shadow-sm"
            >
              <Chevron direction="right" />
            </button>
          </>
        ) : null}
      </div>
      {total > 1 ? (
        <ul className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {frames.map((image, frame) => {
            const selected = frame === index;
            return (
              <li key={`${image.url}-${frame}`} className="shrink-0">
                <button
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${name}, görsel ${frame + 1}`}
                  onClick={() => setIndex(frame)}
                  className={`h-[4.5rem] w-[4.5rem] overflow-hidden rounded-xl bg-[#f3ece3] ${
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
