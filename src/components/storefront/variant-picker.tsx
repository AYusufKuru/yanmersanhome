import Link from "next/link";
import type { ProductVariant } from "@/lib/catalog";

/**
 * Linked products shown as variants. Each one is its own product, so a
 * choice is a link to that product's page, not a cart option.
 */
export function VariantPicker({
  current,
  variants,
}: {
  current: string;
  variants: ProductVariant[];
}) {
  const selected = variants.find((variant) => variant.slug === current);
  return (
    <nav aria-label="Varyantlar" className="mt-4">
      <p className="text-sm text-[#6f6259]">
        Seçenek:{" "}
        <span className="font-semibold text-[#3f2e27]">{selected?.label}</span>
      </p>
      <ul className="mt-2 flex flex-wrap gap-2.5">
        {variants.map((variant) => {
          const active = variant.slug === current;
          const tile = (
            <>
              <span className="relative block h-16 w-16 overflow-hidden rounded-lg bg-[#f4efe8] lg:h-[4.5rem] lg:w-[4.5rem]">
                {variant.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={variant.image}
                    alt=""
                    className={`h-full w-full object-cover ${variant.inStock ? "" : "opacity-50"}`}
                  />
                ) : null}
                {variant.inStock ? null : (
                  <span className="absolute inset-x-0 bottom-0 bg-white/85 py-0.5 text-center text-[10px] font-medium text-[#6f6259]">
                    Tükendi
                  </span>
                )}
              </span>
              <span className="mt-1 block max-w-[4.5rem] truncate text-center text-xs text-[#3f2e27]">
                {variant.label}
              </span>
            </>
          );
          return (
            <li key={variant.slug}>
              {active ? (
                <span
                  aria-current="true"
                  className="block rounded-xl p-1 ring-2 ring-[#3f2e27]"
                >
                  {tile}
                </span>
              ) : (
                <Link
                  href={`/urun/${variant.slug}`}
                  title={variant.label}
                  className="block rounded-xl p-1 ring-1 ring-[#e3d8cc] transition hover:ring-[#8c6239] focus-visible:ring-2 focus-visible:ring-[#3f2e27] focus-visible:outline-none"
                >
                  {tile}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
