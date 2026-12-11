export function formatPersonName(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => {
      const first = part.charAt(0).toLocaleUpperCase("tr-TR");
      const rest = part.slice(1).toLocaleLowerCase("tr-TR");
      return first + rest;
    })
    .join(" ");
}

/** Upper-cases only the first letter ("atatürk cad. no 5" → "Atatürk cad. no 5"). */
export function capitalizeFirst(value: string) {
  const text = value.trim();
  return text.charAt(0).toLocaleUpperCase("tr-TR") + text.slice(1);
}

/**
 * Name shown publicly on reviews and questions: first name and the initial
 * of the last name ("Ayşe K."), so full names are not published.
 */
export function publicName(value: string) {
  const parts = formatPersonName(value).split(" ").filter(Boolean);
  if (parts.length < 2) {
    return parts[0] ?? "";
  }
  const last = parts.at(-1) ?? "";
  return `${parts[0]} ${last.charAt(0)}.`;
}

export function formatDate(value: Date) {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

export function formatPrice(value: number) {
  const whole = Math.abs(value - Math.round(value)) < 0.001;
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(value);
}

/** "120 x 60" → "120 × 60 cm"; other labels unchanged. */
export function formatSize(label: string) {
  const match = /^\s*(\d+)\s*[x×]\s*(\d+)\s*(cm)?\s*$/i.exec(label);
  return match ? `${match[1]} × ${match[2]} cm` : label;
}
