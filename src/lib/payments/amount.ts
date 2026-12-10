/** Decimal amount ("750.5", Prisma Decimal) to integer kuruş. */
export function amountToKurus(value: { toString(): string } | number) {
  const [whole, frac] = canonicalAmount(value).replace("-", "").split(".");
  const kurus = Number(whole) * 100 + Number(frac);
  return canonicalAmount(value).startsWith("-") ? -kurus : kurus;
}

export function canonicalAmount(value: { toString(): string } | number) {
  const raw = value.toString();
  const negative = raw.startsWith("-");
  const [whole, frac = ""] = raw.replace("-", "").split(".");
  const text = `${whole}.${(frac + "00").slice(0, 2)}`;
  return negative ? `-${text}` : text;
}
