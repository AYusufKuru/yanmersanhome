"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type DragEvent,
  type SetStateAction,
} from "react";
import { useAdminToast } from "@/components/admin/admin-toast";
import { imageLimit } from "@/lib/admin/product-images";

/**
 * One image in the editor. `ref` is how the server knows it (`id:` for a
 * saved image, `url:` for a path); a freshly picked file has none until it
 * is uploaded on save.
 */
export type ImageItem = {
  key: string;
  ref: string | null;
  src: string;
  file: File | null;
  alt: string;
};

const accepted = ["image/jpeg", "image/png", "image/webp"];

function Icon({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

const icons = {
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  close: "M6 6l12 12M18 6L6 18",
  star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z",
  upload:
    "M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3",
  grip: "M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01",
};

export function ProductImages({
  items,
  setItems,
  disabled,
}: {
  items: ImageItem[];
  setItems: Dispatch<SetStateAction<ImageItem[]>>;
  disabled: boolean;
}) {
  const notify = useAdminToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef(new Set<string>());
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [fileOver, setFileOver] = useState(false);
  const [path, setPath] = useState("");
  const full = items.length >= imageLimit;

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  function addFiles(list: FileList | File[]) {
    const picked = [...list];
    const files = picked.filter((file) => accepted.includes(file.type));
    const room = Math.max(0, imageLimit - items.length);
    const taken = files.slice(0, room);
    if (files.length < picked.length) {
      notify("Yalnızca JPEG, PNG veya WebP görsel eklenebilir.", "err");
    } else if (taken.length < files.length) {
      notify(`Bir üründe en fazla ${imageLimit} görsel olabilir.`, "err");
    }
    if (taken.length === 0) {
      return;
    }
    const next = taken.map((file) => {
      const src = URL.createObjectURL(file);
      objectUrls.current.add(src);
      return { key: src, ref: null, src, file, alt: "" };
    });
    setItems((current) => [...current, ...next]);
  }

  function addPath() {
    const value = path.trim();
    if (!/^\/(?:catalog|uploads)\/[A-Za-z0-9._/-]+$/.test(value)) {
      notify("Görsel yolu /catalog veya /uploads ile başlamalı.", "err");
      return;
    }
    if (full) {
      notify(`Bir üründe en fazla ${imageLimit} görsel olabilir.`, "err");
      return;
    }
    if (items.some((item) => item.ref === `url:${value}`)) {
      notify("Bu görsel zaten listede.", "err");
      return;
    }
    setItems((current) => [
      ...current,
      {
        key: `path:${value}`,
        ref: `url:${value}`,
        src: value,
        file: null,
        alt: "",
      },
    ]);
    setPath("");
  }

  function remove(key: string) {
    setItems((current) => current.filter((item) => item.key !== key));
    if (objectUrls.current.has(key)) {
      objectUrls.current.delete(key);
      URL.revokeObjectURL(key);
    }
  }

  function move(from: number, to: number) {
    setItems((current) => {
      if (from === to || to < 0 || to >= current.length) {
        return current;
      }
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  function setAlt(key: string, alt: string) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, alt } : item)),
    );
  }

  function hasFiles(event: DragEvent) {
    return event.dataTransfer.types.includes("Files");
  }

  return (
    <div
      className={`relative rounded-xl transition ${
        fileOver ? "ring-2 ring-coffee/50 ring-offset-4 ring-offset-card" : ""
      }`}
      onDragOver={(event) => {
        if (!disabled && hasFiles(event)) {
          event.preventDefault();
          setFileOver(true);
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setFileOver(false);
        }
      }}
      onDrop={(event) => {
        if (hasFiles(event)) {
          event.preventDefault();
          setFileOver(false);
          if (!disabled) {
            addFiles(event.dataTransfer.files);
          }
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accepted.join(",")}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          if (event.target.files) {
            addFiles(event.target.files);
          }
          event.target.value = "";
        }}
      />

      {items.length === 0 ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-coffee/40 bg-background px-6 py-10 text-center transition hover:border-coffee hover:bg-coffee/5 disabled:opacity-60"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-coffee shadow-sm">
            <Icon d={icons.upload} className="h-5 w-5" />
          </span>
          <span className="text-sm font-medium text-espresso">
            Görselleri buraya sürükleyin ya da seçin
          </span>
          <span className="text-xs text-muted">
            JPEG, PNG veya WebP · en fazla {imageLimit} görsel · ilk görsel
            kapak olur
          </span>
        </button>
      ) : (
        <>
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {items.map((item, index) => (
              <li
                key={item.key}
                draggable={!disabled}
                onDragStart={(event) => {
                  setDragKey(item.key);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", item.key);
                }}
                onDragOver={(event) => {
                  if (dragKey === null) {
                    return;
                  }
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (dragKey !== item.key) {
                    move(
                      items.findIndex((other) => other.key === dragKey),
                      index,
                    );
                  }
                }}
                onDrop={(event) => {
                  if (dragKey !== null) {
                    event.preventDefault();
                  }
                }}
                onDragEnd={() => setDragKey(null)}
                className={`group flex flex-col gap-2 transition ${
                  dragKey === item.key ? "scale-[0.97] opacity-40" : ""
                }`}
              >
                <div
                  className={`relative aspect-square overflow-hidden rounded-xl border bg-background ${
                    index === 0
                      ? "border-espresso/60 ring-1 ring-espresso/30"
                      : "border-line"
                  } ${disabled ? "" : "cursor-grab active:cursor-grabbing"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt={item.alt || `Görsel ${index + 1}`}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute top-2 left-2 inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-medium shadow-sm ${
                      index === 0
                        ? "bg-espresso text-background"
                        : "bg-card/90 text-espresso"
                    }`}
                  >
                    {index === 0 ? (
                      <>
                        <Icon d={icons.star} className="h-3 w-3" />
                        Kapak
                      </>
                    ) : (
                      index + 1
                    )}
                  </span>
                  {item.file ? (
                    <span className="absolute bottom-2 left-2 rounded-full bg-emerald-700/90 px-2 py-0.5 text-[11px] font-medium text-white shadow-sm">
                      Yeni
                    </span>
                  ) : null}
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => remove(item.key)}
                    aria-label={`${index + 1}. görseli kaldır`}
                    className="absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-card/90 text-espresso shadow-sm transition hover:bg-danger hover:text-background"
                  >
                    <Icon d={icons.close} className="h-3.5 w-3.5" />
                  </button>
                  <span
                    aria-hidden
                    className="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full bg-card/90 p-1.5 text-espresso opacity-0 shadow-sm transition group-hover:opacity-100 sm:block"
                  >
                    <Icon d={icons.grip} className="h-4 w-4" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 rounded-lg border border-line bg-background p-0.5">
                  <button
                    type="button"
                    disabled={disabled || index === 0}
                    onClick={() => move(index, index - 1)}
                    aria-label={`${index + 1}. görseli sola al`}
                    className="grid h-7 w-7 place-items-center rounded-md text-espresso transition hover:bg-line disabled:opacity-30"
                  >
                    <Icon d={icons.left} />
                  </button>
                  {index === 0 ? (
                    <span className="text-xs text-muted">Kapak görseli</span>
                  ) : (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => move(index, 0)}
                      className="h-7 rounded-md px-2 text-xs font-medium text-espresso transition hover:bg-line"
                    >
                      Kapak yap
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={disabled || index === items.length - 1}
                    onClick={() => move(index, index + 1)}
                    aria-label={`${index + 1}. görseli sağa al`}
                    className="grid h-7 w-7 place-items-center rounded-md text-espresso transition hover:bg-line disabled:opacity-30"
                  >
                    <Icon d={icons.right} />
                  </button>
                </div>
                <input
                  value={item.alt}
                  maxLength={200}
                  disabled={disabled}
                  onChange={(event) => setAlt(item.key, event.target.value)}
                  placeholder="Açıklama (isteğe bağlı)"
                  aria-label={`${index + 1}. görselin açıklaması`}
                  className="h-8 w-full rounded-lg border border-line bg-card px-2.5 text-base text-espresso outline-none placeholder:text-muted/70 focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-xs"
                />
              </li>
            ))}
            {full ? null : (
              <li>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => inputRef.current?.click()}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-coffee/40 bg-background text-center transition hover:border-coffee hover:bg-coffee/5 disabled:opacity-60"
                >
                  <Icon d={icons.upload} className="h-5 w-5 text-coffee" />
                  <span className="text-sm font-medium text-espresso">
                    Görsel ekle
                  </span>
                  <span className="text-xs text-muted">
                    {imageLimit - items.length} yer kaldı
                  </span>
                </button>
              </li>
            )}
          </ol>
          <p className="mt-3 text-xs leading-5 text-muted">
            Sıralamak için görseli tutup sürükleyin ya da oklarla kaydırın.
            Mağazada bu sırayla görünür; ilk görsel kapaktır. Yeni görseller
            kaydedince yüklenir.
          </p>
        </>
      )}

      {fileOver ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-card/85 text-sm font-medium text-espresso">
          Bırakın, görseller eklensin
        </div>
      ) : null}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-xs text-muted hover:text-espresso">
          Dosya yolu ile ekle
        </summary>
        <div className="mt-2 flex gap-2">
          <input
            value={path}
            disabled={disabled}
            onChange={(event) => setPath(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addPath();
              }
            }}
            placeholder="/catalog/ornek.jpg"
            className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-card px-3 text-base text-espresso outline-none focus:border-coffee focus:ring-2 focus:ring-coffee/15 sm:text-sm"
          />
          <button
            type="button"
            disabled={disabled}
            onClick={addPath}
            className="h-9 rounded-lg border border-line bg-card px-3 text-sm text-espresso transition hover:border-coffee/40"
          >
            Ekle
          </button>
        </div>
      </details>
    </div>
  );
}
