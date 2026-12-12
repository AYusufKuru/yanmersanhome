const maxCm = 400;

export type AreaRates = {
  defaultWidth: number;
  defaultHeight: number;
  areaIncrease: number;
  areaDecrease: number;
};

export function roundLira(value: number) {
  return Math.round(value * 100) / 100;
}

export function sizedLira(
  base: number,
  width: number,
  height: number,
  rates: AreaRates,
) {
  if (
    rates.defaultWidth < 1 ||
    rates.defaultHeight < 1 ||
    width < 1 ||
    height < 1
  ) {
    return roundLira(Math.max(base, 0));
  }
  const delta = width * height - rates.defaultWidth * rates.defaultHeight;
  let next = base;
  if (delta > 0) {
    next += delta * rates.areaIncrease;
  } else if (delta < 0) {
    next -= Math.abs(delta) * rates.areaDecrease;
  }
  return roundLira(Math.max(next, 0));
}

export function parseCustomDimensions(
  raw: string | null,
): { error: string } | { width: number; height: number } | null {
  const text = raw?.trim() ?? "";
  if (!text) {
    return null;
  }
  const match = /^(\d+)\s*x\s*(\d+)$/i.exec(text);
  if (!match) {
    return { error: "Ölçüyü en ve boy olarak girin." };
  }
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (width < 1 || height < 1 || width > maxCm || height > maxCm) {
    return { error: "Ölçü 1 ile 400 cm arasında olmalı." };
  }
  return { width, height };
}

export function resolveSize(
  customSize: string | null,
  rates: AreaRates,
): { error: string } | { label: string; width: number; height: number } {
  const custom = parseCustomDimensions(customSize);
  if (custom && "error" in custom) {
    return custom;
  }
  const ready = rates.defaultWidth >= 1 && rates.defaultHeight >= 1;
  if (custom) {
    if (!ready) {
      return { error: "Bu ürün için özel ölçü kapalı." };
    }
    return {
      label: `${custom.width} x ${custom.height}`,
      width: custom.width,
      height: custom.height,
    };
  }
  if (!ready) {
    return { label: "", width: 0, height: 0 };
  }
  return {
    label: `${rates.defaultWidth} x ${rates.defaultHeight}`,
    width: rates.defaultWidth,
    height: rates.defaultHeight,
  };
}

/**
 * A line whose size differs from the product's standard size is cut to the
 * buyer's measurements: made to order, so no right of withdrawal (Mesafeli
 * Sözleşmeler Yönetmeliği m.15). Standard-size lines ship from stock.
 */
export function isMadeToOrder(label: string, rates: AreaRates) {
  const dims = parseCustomDimensions(label);
  if (!dims || "error" in dims) {
    return false;
  }
  return (
    dims.width !== rates.defaultWidth || dims.height !== rates.defaultHeight
  );
}

export function unitLiraFromLabel(
  base: number,
  label: string,
  rates: AreaRates,
) {
  const dims = parseCustomDimensions(label);
  if (!dims || "error" in dims) {
    return roundLira(Math.max(base, 0));
  }
  return sizedLira(base, dims.width, dims.height, rates);
}
