const dayMs = 24 * 60 * 60 * 1000;

export type PricePoint = { price: number; at: Date };

/**
 * The old price a discount may be shown against: the lowest price in effect
 * during the 30 days before the current price started. Null when there is
 * no such history or the current price is not lower, so a typed-in or
 * imagined "old price" can never appear.
 */
export function referencePrice(points: PricePoint[], current: number) {
  const sorted = [...points].sort((a, b) => a.at.getTime() - b.at.getTime());
  const latest = sorted.at(-1);
  if (!latest || latest.price !== current) {
    return null;
  }
  // When the current price began (identical consecutive rows count as one).
  let startIndex = sorted.length - 1;
  while (startIndex > 0 && sorted[startIndex - 1]!.price === current) {
    startIndex -= 1;
  }
  const start = sorted[startIndex]!.at.getTime();
  const windowStart = start - 30 * dayMs;
  const before = sorted.slice(0, startIndex);
  // Prices that were in effect at some point inside the window: those set
  // inside it, plus the one already running when it opened.
  const inWindow = before.filter((point) => point.at.getTime() >= windowStart);
  const running = before
    .filter((point) => point.at.getTime() < windowStart)
    .at(-1);
  const prices = [...inWindow, ...(running ? [running] : [])].map(
    (point) => point.price,
  );
  if (prices.length === 0) {
    return null;
  }
  const lowest = Math.min(...prices);
  return lowest > current ? lowest : null;
}
