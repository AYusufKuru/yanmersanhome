/**
 * Procedural placeholder textures (drawn in the browser, no image files).
 * Marble will be replaced by photos of the real slabs.
 */
import type { MarbleId } from "@/lib/customizer/demo-product";

/**
 * Marbles with a real slab photo. `spanCm` is how many cm the photo covers,
 * so the grain keeps its real size on every tray size.
 */
export const marblePhotos: Partial<
  Record<MarbleId, { url: string; swatch: string; spanCm: number }>
> = {
  siyah: {
    url: "/customizer/gri-mermer.jpg",
    swatch: "/customizer/gri-mermer-kucuk.jpg",
    spanCm: 64,
  },
};

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function noise(x: number, y: number, seed: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, seed: number, octaves: number) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * noise(x * freq, y * freq, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

type Rgb = [number, number, number];

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

/** Tuned to the product photos: near-plain glossy white, speckled grey. */
const marbleLook: Record<
  MarbleId,
  {
    base: Rgb;
    cloud: Rgb;
    vein: Rgb;
    strong: number;
    fine: number;
    speckle: number;
    sharp: number;
  }
> = {
  beyaz: {
    base: [247, 246, 243],
    cloud: [238, 237, 233],
    vein: [214, 213, 209],
    strong: 0.35,
    fine: 0.2,
    speckle: 3,
    sharp: 30,
  },
  siyah: {
    base: [142, 143, 143],
    cloud: [110, 111, 112],
    vein: [186, 187, 186],
    strong: 0.32,
    fine: 0.16,
    speckle: 18,
    sharp: 110,
  },
};

const marbleCache = new Map<string, HTMLCanvasElement>();

/** Square marble image; the pattern is the same at every size. */
export function marbleCanvas(id: MarbleId, size: number) {
  const key = `${id}:${size}`;
  const cached = marbleCache.get(key);
  if (cached) {
    return cached;
  }
  const look = marbleLook[id];
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }
  const image = ctx.createImageData(size, size);
  const scale = 6 / size;
  const sharp = look.sharp;
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const x = px * scale;
      const y = py * scale;
      const cloud = fbm(x * 0.55, y * 0.55, 11, 4);
      const warp = fbm(x * 0.8, y * 0.8, 23, 5);
      const main = Math.abs(
        Math.sin((x * 0.85 + y * 0.42) * 1.25 + warp * 7.5),
      );
      const fineWarp = fbm(x * 1.6, y * 1.6, 37, 4);
      const fine = Math.abs(
        Math.sin((x * 0.25 - y * 1.05) * 2.2 + fineWarp * 10),
      );
      const strong = Math.pow(1 - main, sharp) * look.strong;
      const thin = Math.pow(1 - fine, sharp * 2.4) * look.fine;
      const haze = Math.pow(1 - main, 5) * 0.12;
      let color = mix(look.base, look.cloud, Math.min(cloud * 1.2, 1));
      color = mix(color, look.vein, Math.min(strong + thin + haze, 1));
      const grain = (hash(px, py, 71) - 0.5) * look.speckle;
      const i = (py * size + px) * 4;
      image.data[i] = color[0] + grain;
      image.data[i + 1] = color[1] + grain;
      image.data[i + 2] = color[2] + grain;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  marbleCache.set(key, canvas);
  return canvas;
}

let woodCache: HTMLCanvasElement | null = null;

/** Oak-like table top, grain along x. */
export function woodCanvas() {
  if (woodCache) {
    return woodCache;
  }
  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas;
  }
  const image = ctx.createImageData(width, height);
  const light: Rgb = [190, 150, 108];
  const dark: Rgb = [140, 100, 66];
  const line: Rgb = [112, 76, 48];
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const x = px / width;
      const y = py / height;
      const band = fbm(x * 2, y * 14, 5, 4);
      const grain = Math.abs(Math.sin(y * 90 + fbm(x * 3, y * 6, 9, 4) * 14));
      let color = mix(light, dark, band);
      color = mix(color, line, Math.pow(1 - grain, 14) * 0.5);
      const fleck = hash(px, py, 3) * 10 - 5;
      const i = (py * width + px) * 4;
      image.data[i] = color[0] + fleck;
      image.data[i + 1] = color[1] + fleck;
      image.data[i + 2] = color[2] + fleck;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  woodCache = canvas;
  return canvas;
}

export type EngravingFont = { family: string; weight: string };

/**
 * Laser engraving look: matte, slightly recessed lettering — darker on white
 * marble, frosted light grey on black marble. Transparent elsewhere.
 */
/** Canvas pixels per cm of stone for engravings. */
const engravePerCm = 64;

/**
 * Draws the text at `sizeCm` letter size and returns the drawn area in cm,
 * so the plane carrying it matches the real engraving size.
 */
export function drawEngraving(
  canvas: HTMLCanvasElement,
  options: {
    text: string;
    font: EngravingFont;
    sizeCm: number;
    marble: MarbleId;
  },
): { widthCm: number; heightCm: number } {
  const ctx = canvas.getContext("2d");
  const lines = options.text.split("\n");
  const fontAt = (px: number) =>
    `${options.font.weight} ${px}px ${options.font.family}`;
  let perCm = engravePerCm;
  let size = options.sizeCm * perCm;
  if (!ctx) {
    return { widthCm: options.sizeCm, heightCm: options.sizeCm };
  }
  ctx.font = fontAt(size);
  let widest = Math.max(...lines.map((line) => ctx.measureText(line).width), 1);
  // Large texts: fewer pixels per cm so the canvas stays within GPU limits.
  const limit = 2048;
  const pad = size * 0.25;
  if (widest + pad * 2 > limit) {
    const scale = limit / (widest + pad * 2);
    perCm *= scale;
    size *= scale;
    widest *= scale;
  }
  const lineHeight = size * 1.15;
  const width = Math.max(8, Math.ceil(widest + size * 0.5));
  const height = Math.max(8, Math.ceil(lines.length * lineHeight + size * 0.3));
  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);
  ctx.font = fontAt(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const top = height / 2 - ((lines.length - 1) * lineHeight) / 2;
  const depth = Math.max(1, size * 0.03);
  const dark = options.marble === "siyah";
  const passes: { color: string; dy: number }[] = dark
    ? [
        { color: "rgba(40, 40, 40, 0.55)", dy: -depth },
        { color: "rgba(226, 226, 222, 0.95)", dy: 0 },
      ]
    : [
        { color: "rgba(255, 255, 255, 0.8)", dy: depth },
        { color: "rgba(60, 62, 66, 0.5)", dy: -depth },
        { color: "rgba(128, 130, 134, 0.95)", dy: 0 },
      ];
  for (const pass of passes) {
    ctx.fillStyle = pass.color;
    lines.forEach((line, index) => {
      ctx.fillText(line, width / 2, top + index * lineHeight + pass.dy);
    });
  }
  // Frosted grain inside the letters only.
  ctx.globalCompositeOperation = "source-atop";
  const dots = Math.round((width * height) / 18);
  for (let i = 0; i < dots; i += 1) {
    const x = hash(i, 1, 7) * width;
    const y = hash(i, 2, 7) * height;
    ctx.fillStyle = dark
      ? `rgba(255, 255, 255, ${hash(i, 3, 7) * 0.25})`
      : `rgba(60, 54, 48, ${hash(i, 3, 7) * 0.22})`;
    ctx.fillRect(x, y, 1.4, 1.4);
  }
  ctx.globalCompositeOperation = "source-over";
  return { widthCm: width / perCm, heightCm: height / perCm };
}
