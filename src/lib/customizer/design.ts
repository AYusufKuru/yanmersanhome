import { roundLira, sizedLira } from "@/lib/size-price";
import type { CustomizerProduct, HandleId, MarbleId } from "./demo-product";

/**
 * One engraved text on the top face. x/y is its centre in cm from the stone
 * centre (x to the right, y towards the front), size is the letter size in cm
 * and rotation is degrees counter-clockwise seen from above.
 */
export type TextItem = {
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
};

export type Design = {
  width: number;
  depth: number;
  marble: MarbleId;
  handle: HandleId;
  font: string;
  texts: TextItem[];
};

export function initialDesign(product: CustomizerProduct): Design {
  return {
    width: product.defaultWidth,
    depth: product.defaultDepth,
    marble: product.marbles[0].id,
    handle: product.handles[0].id,
    font: product.fonts[0].id,
    texts: [
      {
        id: "yazi-1",
        text: "Ayşe & Mehmet",
        x: 0,
        y: 0,
        size: product.defaultTextSize,
        rotation: 0,
      },
    ],
  };
}

/** Whole centimetres inside the product's range; anything unreadable → min. */
export function clampSize(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Letter size in 0.1 cm steps inside the product's range. */
/** Typographic point (punto): 1/72 inch. */
export const cmPerPoint = 2.54 / 72;

/** Letter size in cm shown as whole points. */
export function toPoints(cm: number) {
  return Math.round(cm / cmPerPoint);
}

/** Letter size in cm for whole `points`, kept within the product's range. */
export function textSizeFromPoints(points: number, product: CustomizerProduct) {
  if (!Number.isFinite(points)) {
    return product.defaultTextSize;
  }
  const cm = Math.round(points) * cmPerPoint;
  return Math.min(product.maxTextSize, Math.max(product.minTextSize, cm));
}

/** Degrees in (-180, 180], whole numbers. */
export function normalizeAngle(degrees: number) {
  if (!Number.isFinite(degrees)) {
    return 0;
  }
  let angle = Math.round(degrees) % 360;
  if (angle > 180) {
    angle -= 360;
  } else if (angle <= -180) {
    angle += 360;
  }
  return angle === 0 ? 0 : angle;
}

/** Edge margin kept free of text centres, cm. */
export const textMargin = 1.5;

/** Keeps a text centre on the stone's top face. */
export function clampTextPosition(
  x: number,
  y: number,
  size: { width: number; depth: number },
) {
  const maxX = Math.max(size.width / 2 - textMargin, 0);
  const maxY = Math.max(size.depth / 2 - textMargin, 0);
  const fx = Number.isFinite(x) ? x : 0;
  const fy = Number.isFinite(y) ? y : 0;
  return {
    x: Math.round(Math.min(maxX, Math.max(-maxX, fx)) * 10) / 10,
    y: Math.round(Math.min(maxY, Math.max(-maxY, fy)) * 10) / 10,
  };
}

/**
 * Fits a drawn text box (half width/height in cm, rotated) inside the top
 * face: returns a centre that keeps the whole box on the stone and a scale
 * (≤ 1) for texts larger than the stone.
 */
export function fitTextBox(
  x: number,
  y: number,
  box: { halfWidth: number; halfHeight: number; rotation: number },
  size: { width: number; depth: number },
  edge = 0.5,
) {
  const rad = (box.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const ex = box.halfWidth * cos + box.halfHeight * sin;
  const ey = box.halfWidth * sin + box.halfHeight * cos;
  const roomX = Math.max(size.width / 2 - edge, 0.1);
  const roomY = Math.max(size.depth / 2 - edge, 0.1);
  const scale = Math.min(
    1,
    roomX / Math.max(ex, 0.01),
    roomY / Math.max(ey, 0.01),
  );
  const maxX = roomX - ex * scale;
  const maxY = roomY - ey * scale;
  const fx = Number.isFinite(x) ? x : 0;
  const fy = Number.isFinite(y) ? y : 0;
  return {
    x: Math.min(maxX, Math.max(-maxX, fx)),
    y: Math.min(maxY, Math.max(-maxY, fy)),
    scale,
  };
}

/** Keeps at most `maxLines` lines and `maxChars` characters (line breaks excluded). */
export function cleanText(text: string, maxChars: number, maxLines: number) {
  const lines = text.replace(/\r/g, "").split("\n").slice(0, maxLines);
  let left = maxChars;
  return lines
    .map((line) => {
      const kept = Array.from(line).slice(0, Math.max(left, 0)).join("");
      left -= Array.from(kept).length;
      return kept;
    })
    .join("\n");
}

/** A new text placed below the last one, inside the stone. */
export function nextTextItem(
  product: CustomizerProduct,
  design: Design,
): TextItem | null {
  if (design.texts.length >= product.maxTexts) {
    return null;
  }
  let n = design.texts.length + 1;
  while (design.texts.some((item) => item.id === `yazi-${n}`)) {
    n += 1;
  }
  const step = design.depth / 4;
  const y = design.texts.length % 2 === 1 ? step : -step;
  return {
    id: `yazi-${n}`,
    text: "",
    ...clampTextPosition(0, y, design),
    size: Math.min(product.defaultTextSize, 1.6),
    rotation: 0,
  };
}

export function usedTexts(design: Design) {
  return design.texts.filter((item) => item.text.trim() !== "");
}

export type DesignQuote = {
  base: number;
  sizeDelta: number;
  extraTextCount: number;
  extraText: number;
  total: number;
};

/** Preview price. The real order price must be recomputed on the server. */
export function quoteDesign(
  product: CustomizerProduct,
  design: Design,
): DesignQuote {
  const width = clampSize(design.width, product.minWidth, product.maxWidth);
  const depth = clampSize(design.depth, product.minDepth, product.maxDepth);
  const sized = sizedLira(product.basePrice, width, depth, {
    defaultWidth: product.defaultWidth,
    defaultHeight: product.defaultDepth,
    areaIncrease: product.areaIncrease,
    areaDecrease: product.areaDecrease,
  });
  const texts = usedTexts(design).slice(0, product.maxTexts);
  const extraTextCount = Math.max(texts.length - 1, 0);
  const extraText = roundLira(extraTextCount * product.extraTextPrice);
  return {
    base: product.basePrice,
    sizeDelta: roundLira(sized - product.basePrice),
    extraTextCount,
    extraText,
    total: roundLira(sized + extraText),
  };
}
