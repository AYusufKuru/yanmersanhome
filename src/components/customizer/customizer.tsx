"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type {
  CustomizerProduct,
  MarbleId,
} from "@/lib/customizer/demo-product";
import {
  clampSize,
  clampTextPosition,
  cleanText,
  initialDesign,
  nextTextItem,
  normalizeAngle,
  quoteDesign,
  textSizeFromPoints,
  toPoints,
  usedTexts,
  type Design,
  type TextItem,
} from "@/lib/customizer/design";
import { formatPrice } from "@/lib/format";
import { marbleCanvas, marblePhotos } from "./textures";
import type { ViewMode } from "./viewer";

export type FontChoice = {
  id: string;
  label: string;
  family: string;
  weight: string;
};

const Viewer = dynamic(() => import("./viewer"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted">
      3D görünüm hazırlanıyor…
    </div>
  ),
});

function Section({
  step,
  title,
  children,
}: {
  step: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-line pt-5">
      <h2 className="mb-3 flex items-center gap-2 font-display text-lg text-espresso">
        <span className="flex size-6 items-center justify-center rounded-full bg-espresso text-xs text-background">
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function SizeField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3">
        <label className="text-sm text-muted" htmlFor={`olcu-${label}`}>
          {label}
          <span className="ml-1 text-xs">
            ({min}–{max} cm)
          </span>
        </label>
        <div className="flex items-center gap-1">
          <input
            id={`olcu-${label}`}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={draft ?? value}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              if (draft !== null) {
                onChange(clampSize(Number(draft), min, max));
                setDraft(null);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
            className="w-16 scroll-mt-[calc(42dvh+20px)] rounded-lg border border-line bg-card px-2 py-1 text-right text-sm text-espresso lg:scroll-mt-6"
          />
          <span className="text-sm text-muted">cm</span>
        </div>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-coffee"
      />
    </div>
  );
}

function MarbleSwatch({ id }: { id: MarbleId }) {
  const photo = marblePhotos[id];
  if (photo) {
    return (
      <span
        aria-hidden
        className="block h-16 w-full bg-cover bg-center"
        style={{ backgroundImage: `url(${photo.swatch})` }}
      />
    );
  }
  return (
    <canvas
      aria-hidden
      width={160}
      height={64}
      className="block h-16 w-full"
      ref={(canvas) => {
        const ctx = canvas?.getContext("2d");
        ctx?.drawImage(marbleCanvas(id, 160), 0, 48, 160, 64, 0, 0, 160, 64);
      }}
    />
  );
}

export function Customizer({
  product,
  fonts,
}: {
  product: CustomizerProduct;
  fonts: FontChoice[];
}) {
  const [design, setDesign] = useState<Design>(() => initialDesign(product));
  const [mode, setMode] = useState<ViewMode>("urun");
  const [showMeasures, setShowMeasures] = useState(true);
  const [selectedText, setSelectedText] = useState<string | null>(
    () => initialDesign(product).texts[0]?.id ?? null,
  );
  const [fontsVersion, setFontsVersion] = useState(0);

  // The header scrolls away on this page (see globals.css).
  useEffect(() => {
    const root = document.querySelector(".store-surface");
    root?.classList.add("customizer-page");
    return () => root?.classList.remove("customizer-page");
  }, []);
  const quote = quoteDesign(product, design);
  const used = usedTexts(design);
  const font = fonts.find((f) => f.id === design.font) ?? fonts[0];
  const engravingFont = useMemo(
    () => ({ family: font.family, weight: font.weight }),
    [font.family, font.weight],
  );

  useEffect(() => {
    let alive = true;
    Promise.all(
      fonts.map((f) =>
        document.fonts.load(`${f.weight} 48px ${f.family}`, "AyşeĞİÇÖÜ&"),
      ),
    )
      .catch(() => undefined)
      .then(() => {
        if (alive) {
          setFontsVersion((v) => v + 1);
        }
      });
    return () => {
      alive = false;
    };
  }, [fonts]);

  const update = (patch: Partial<Design>) =>
    setDesign((current) => ({ ...current, ...patch }));

  const updateText = (
    id: string,
    patch: (item: TextItem) => Partial<TextItem>,
  ) =>
    setDesign((current) => ({
      ...current,
      texts: current.texts.map((item) =>
        item.id === id ? { ...item, ...patch(item) } : item,
      ),
    }));

  const moveText = (id: string, x: number, y: number) =>
    setDesign((current) => ({
      ...current,
      texts: current.texts.map((item) =>
        item.id === id
          ? { ...item, ...clampTextPosition(x, y, current) }
          : item,
      ),
    }));

  const rotateText = (id: string, degrees: number) =>
    updateText(id, () => ({ rotation: normalizeAngle(degrees) }));

  const addText = () => {
    const next = nextTextItem(product, design);
    if (!next) {
      return;
    }
    setDesign((current) => ({ ...current, texts: [...current.texts, next] }));
    setSelectedText(next.id);
  };

  const removeText = (id: string) => {
    setDesign((current) => ({
      ...current,
      texts: current.texts.filter((item) => item.id !== id),
    }));
    setSelectedText((current) => (current === id ? null : current));
  };

  const marbleLabel =
    product.marbles.find((m) => m.id === design.marble)?.label ?? "";
  const handleLabel =
    product.handles.find((h) => h.id === design.handle)?.label ?? "";

  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:pt-2 lg:pb-8">
      <div className="sticky top-0 z-30 h-[42dvh] min-h-[260px] overflow-hidden bg-[radial-gradient(ellipse_at_center,#eee4d6_0%,#d8c7b1_80%)] shadow-[0_10px_24px_-18px_rgb(74_52_38/0.6)] lg:top-4 lg:z-auto lg:ml-4 lg:h-[calc(100dvh-2rem)] lg:rounded-3xl lg:shadow-none">
        <Viewer
          mode={mode}
          showMeasures={showMeasures}
          width={design.width}
          depth={design.depth}
          thickness={product.thickness}
          marble={design.marble}
          handle={design.handle}
          texts={design.texts}
          font={engravingFont}
          fontsVersion={fontsVersion}
          selectedText={selectedText}
          editable={mode === "urun"}
          onSelectText={setSelectedText}
          onMoveText={moveText}
          onRotateText={rotateText}
        />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
          <span className="rounded-full bg-warning px-3 py-1 text-xs font-semibold tracking-wide text-white uppercase shadow">
            Demo · örnek görseller
          </span>
          <div className="pointer-events-auto flex rounded-full border border-line bg-card/95 p-1 shadow-sm">
            {(
              [
                ["urun", "Ürün"],
                ["masa", "Masada gör"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                aria-pressed={mode === id}
                className={`rounded-full px-4 py-1.5 text-sm transition ${
                  mode === id
                    ? "bg-espresso text-background"
                    : "text-espresso hover:bg-cream"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
          <p className="rounded-full bg-card/90 px-3 py-1 text-xs text-muted">
            {mode === "masa"
              ? "Gerçek ölçüyle: yanındaki tabak Ø 27 cm"
              : "Sürükleyerek çevirin, kaydırarak yaklaşın"}
          </p>
          <button
            type="button"
            onClick={() => setShowMeasures((v) => !v)}
            aria-pressed={showMeasures}
            className="rounded-full border border-line bg-card/95 px-3 py-1 text-xs text-espresso shadow-sm hover:bg-cream"
          >
            {showMeasures ? "Ölçüleri gizle" : "Ölçüleri göster"}
          </button>
        </div>
      </div>

      <aside className="flex flex-col gap-5 bg-card/80 px-4 py-6 sm:px-6 lg:rounded-3xl lg:mx-4">
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">
            Kişiselleştir
          </p>
          <h1 className="font-display text-2xl text-espresso">
            {product.name}
          </h1>
          <p className="mt-1 text-sm text-muted">{product.summary}</p>
        </div>

        <Section step={1} title="Ölçüler">
          <div className="flex flex-col gap-4">
            <SizeField
              label="En"
              value={design.width}
              min={product.minWidth}
              max={product.maxWidth}
              onChange={(width) => update({ width })}
            />
            <SizeField
              label="Boy"
              value={design.depth}
              min={product.minDepth}
              max={product.maxDepth}
              onChange={(depth) => update({ depth })}
            />
            <p className="text-xs text-muted">
              Kalınlık {product.thickness} cm (sabit).
            </p>
          </div>
        </Section>

        <Section step={2} title="Mermer cinsi">
          <div className="grid grid-cols-2 gap-3">
            {product.marbles.map((marble) => (
              <button
                key={marble.id}
                type="button"
                onClick={() => update({ marble: marble.id })}
                aria-pressed={design.marble === marble.id}
                className={`overflow-hidden rounded-xl border text-left transition ${
                  design.marble === marble.id
                    ? "border-espresso ring-2 ring-espresso/30"
                    : "border-line hover:border-latte"
                }`}
              >
                <MarbleSwatch id={marble.id} />
                <span className="block px-3 py-2 text-sm text-espresso">
                  {marble.label}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            Doku örnektir; gerçek taş fotoğraflarıyla değişecek.
          </p>
        </Section>

        <Section step={3} title="Kulp">
          <div className="grid grid-cols-2 gap-2">
            {product.handles.map((handle) => (
              <button
                key={handle.id}
                type="button"
                onClick={() => update({ handle: handle.id })}
                aria-pressed={design.handle === handle.id}
                className={`rounded-xl border px-3 py-2 text-left transition ${
                  design.handle === handle.id
                    ? "border-espresso bg-cream"
                    : "border-line hover:border-latte"
                }`}
              >
                <span className="block text-sm text-espresso">
                  {handle.label}
                </span>
                <span className="block text-xs text-muted">{handle.note}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section step={4} title="Lazer yazı">
          <p className="mb-3 text-xs text-muted">
            Yazıyı taşın üzerinde sürükleyerek taşıyın, köşesindeki yuvarlak
            tutamaçla döndürün. İlk yazı ücretsiz, her ek yazı +
            {formatPrice(product.extraTextPrice)}.
          </p>
          <div className="mb-4 grid grid-cols-2 gap-2">
            {fonts.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => update({ font: f.id })}
                aria-pressed={design.font === f.id}
                className={`rounded-xl border px-3 py-2 transition ${
                  design.font === f.id
                    ? "border-espresso bg-cream"
                    : "border-line hover:border-latte"
                }`}
              >
                <span
                  className="block truncate text-xl text-espresso"
                  style={{ fontFamily: f.family, fontWeight: f.weight }}
                >
                  Ayşe &amp; Mehmet
                </span>
                <span className="block text-xs text-muted">{f.label}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3">
            {design.texts.map((item, index) => {
              const filled = item.text.trim() !== "";
              const paid = filled && used[0]?.id !== item.id;
              const active = selectedText === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedText(item.id)}
                  className={`rounded-xl border p-3 transition ${
                    active ? "border-coffee bg-cream/60" : "border-line"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`yazi-${item.id}`}
                      className="text-sm text-espresso"
                    >
                      Yazı {index + 1}
                    </label>
                    <div className="flex items-center gap-2">
                      {filled ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            paid
                              ? "bg-warning/15 text-warning"
                              : "bg-success/15 text-success"
                          }`}
                        >
                          {paid
                            ? `+${formatPrice(product.extraTextPrice)}`
                            : "Ücretsiz"}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeText(item.id);
                        }}
                        className="rounded-full px-2 py-0.5 text-xs text-danger hover:bg-danger/10"
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                  <textarea
                    id={`yazi-${item.id}`}
                    value={item.text}
                    rows={product.maxLines}
                    placeholder={"İsimler\nTarih"}
                    onFocus={() => setSelectedText(item.id)}
                    onChange={(event) =>
                      updateText(item.id, () => ({
                        text: cleanText(
                          event.target.value,
                          product.maxChars,
                          product.maxLines,
                        ),
                      }))
                    }
                    className="w-full scroll-mt-[calc(42dvh+20px)] resize-none rounded-lg border border-line bg-background px-3 py-2 text-sm text-espresso lg:scroll-mt-6"
                  />
                  <p className="mt-1 text-right text-xs text-muted">
                    {Array.from(item.text.replace(/\n/g, "")).length}/
                    {product.maxChars} · en çok {product.maxLines} satır
                  </p>
                  {active ? (
                    <div className="mt-2 flex flex-col gap-3 border-t border-line pt-3">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <label
                            htmlFor={`boyut-${item.id}`}
                            className="text-muted"
                          >
                            Yazı boyutu
                          </label>
                          <span className="text-espresso">
                            {toPoints(item.size)} punto
                          </span>
                        </div>
                        <input
                          id={`boyut-${item.id}`}
                          type="range"
                          min={toPoints(product.minTextSize)}
                          max={toPoints(product.maxTextSize)}
                          step={1}
                          value={toPoints(item.size)}
                          onChange={(event) =>
                            updateText(item.id, () => ({
                              size: textSizeFromPoints(
                                Number(event.target.value),
                                product,
                              ),
                            }))
                          }
                          className="w-full accent-coffee"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <label
                            htmlFor={`aci-${item.id}`}
                            className="text-muted"
                          >
                            Açı
                          </label>
                          <span className="flex items-center gap-2 text-espresso">
                            {item.rotation}°
                            {item.rotation !== 0 ? (
                              <button
                                type="button"
                                onClick={() => rotateText(item.id, 0)}
                                className="rounded-full border border-line px-2 py-0.5 text-xs hover:bg-cream"
                              >
                                Düzelt
                              </button>
                            ) : null}
                          </span>
                        </div>
                        <input
                          id={`aci-${item.id}`}
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={item.rotation}
                          onChange={(event) =>
                            rotateText(item.id, Number(event.target.value))
                          }
                          className="w-full accent-coffee"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => moveText(item.id, 0, item.y)}
                          className="rounded-full border border-line px-3 py-1 text-xs text-espresso hover:bg-cream"
                        >
                          Yatayda ortala
                        </button>
                        <button
                          type="button"
                          onClick={() => moveText(item.id, item.x, 0)}
                          className="rounded-full border border-line px-3 py-1 text-xs text-espresso hover:bg-cream"
                        >
                          Dikeyde ortala
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
            <button
              type="button"
              onClick={addText}
              disabled={design.texts.length >= product.maxTexts}
              className="rounded-xl border border-dashed border-latte px-3 py-2 text-sm text-espresso transition hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
            >
              {design.texts.length >= product.maxTexts
                ? `En çok ${product.maxTexts} yazı eklenebilir`
                : design.texts.some((t) => t.text.trim() !== "")
                  ? `+ Yazı ekle (+${formatPrice(product.extraTextPrice)})`
                  : "+ Yazı ekle"}
            </button>
          </div>
        </Section>

        <section className="rounded-2xl border border-line bg-background p-4">
          <h2 className="mb-2 text-sm font-medium text-espresso">Özet</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between gap-3 text-muted">
              <dt>
                {design.width} × {design.depth} cm · {marbleLabel} ·{" "}
                {handleLabel}
              </dt>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">
                Taban fiyat ({product.defaultWidth} × {product.defaultDepth} cm)
              </dt>
              <dd>{formatPrice(quote.base)}</dd>
            </div>
            {quote.sizeDelta !== 0 ? (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Ölçü farkı</dt>
                <dd>
                  {quote.sizeDelta > 0 ? "+" : "−"}
                  {formatPrice(Math.abs(quote.sizeDelta))}
                </dd>
              </div>
            ) : null}
            {quote.extraTextCount > 0 ? (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">
                  Ek yazı ({quote.extraTextCount} alan)
                </dt>
                <dd>+{formatPrice(quote.extraText)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-3 border-t border-line pt-2 text-base font-medium text-espresso">
              <dt>Toplam</dt>
              <dd>{formatPrice(quote.total)}</dd>
            </div>
          </dl>
          <button
            type="button"
            disabled
            className="mt-4 w-full cursor-not-allowed rounded-full bg-espresso/40 px-5 py-3 text-sm font-medium text-background"
          >
            Sepete ekle
          </button>
          <p className="mt-2 text-xs text-muted">
            Demo: fiyatlar örnektir, sepete ekleme bir sonraki aşamada açılacak.
          </p>
          <p className="mt-3 rounded-lg bg-cream/70 px-3 py-2 text-xs text-espresso">
            Kişiye özel üretilen ürünlerde cayma hakkı yoktur (Mesafeli
            Sözleşmeler Yönetmeliği m.15/1-ç). Ayıplı ürünlerde yasal haklarınız
            saklıdır.
          </p>
        </section>
      </aside>
    </div>
  );
}
