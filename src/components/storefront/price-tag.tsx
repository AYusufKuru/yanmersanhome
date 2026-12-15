import { formatPrice } from "@/lib/format";

/**
 * Card price in the display face, readable but light; with a lower price
 * than the last 30 days' lowest, it takes the accent colour and shows that
 * reference struck through plus a soft percentage chip.
 */
export function PriceTag({
  price,
  compareAtPrice,
  size = "md",
}: {
  price: number;
  compareAtPrice: number | null;
  size?: "sm" | "md";
}) {
  const compare =
    compareAtPrice !== null && compareAtPrice > price ? compareAtPrice : null;
  const percent = compare ? Math.round((1 - price / compare) * 100) : 0;

  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span
        className={`font-display leading-none ${
          size === "sm" ? "text-[1.05rem] sm:text-xl" : "text-xl"
        } ${compare ? "text-coffee" : "text-espresso"}`}
      >
        {formatPrice(price)}
      </span>
      {compare ? (
        <>
          <span
            className={`leading-none text-muted/80 line-through decoration-muted/50 ${
              size === "sm" ? "text-xs sm:text-sm" : "text-sm"
            }`}
          >
            <span className="sr-only">Son 30 günün en düşük fiyatı: </span>
            {formatPrice(compare)}
          </span>
          {percent >= 1 ? (
            <span className="self-center rounded-full bg-coffee/10 px-2 py-[3px] text-[11px] leading-none font-medium text-coffee">
              %{percent} indirim
            </span>
          ) : null}
        </>
      ) : null}
    </span>
  );
}
