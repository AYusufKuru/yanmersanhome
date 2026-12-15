import type { Metadata } from "next";
import Link from "next/link";
import { demoProducts } from "@/lib/customizer/demo-product";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Kişiselleştir",
  description:
    "Ölçüsünü, mermer cinsini, kulpunu ve lazer yazısını seçerek ürününüzü 3D olarak tasarlayın.",
  // Demo with placeholder data: keep it out of search results.
  robots: { index: false, follow: false },
};

export const instant = false;

export default function CustomizeIndexPage() {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <span className="rounded-full bg-warning px-3 py-1 text-xs font-semibold tracking-wide text-white uppercase">
        Demo
      </span>
      <h1 className="mt-4 font-display text-3xl text-espresso sm:text-4xl">
        Kendi ürününü tasarla
      </h1>
      <p className="mt-2 max-w-2xl text-muted">
        Bir ürün seçin; ölçüsünü, mermer cinsini, kulpunu ve lazer yazısını
        belirleyin. Her seçim 3D modelde anında görünür, “Masada gör” ile gerçek
        boyutunu tabakların yanında görürsünüz.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {demoProducts.map((product) => (
          <li key={product.slug}>
            <Link
              href={`/kisisellestir/${product.slug}`}
              className="group block overflow-hidden rounded-2xl border border-line bg-card transition hover:border-latte hover:shadow-md"
            >
              <span className="flex h-40 items-center justify-center bg-[radial-gradient(ellipse_at_center,#ffffff_0%,#e9e6df_80%)]">
                <span className="h-16 w-40 rounded-md bg-[linear-gradient(120deg,#f4f3ef_0%,#dedcd6_45%,#f4f3ef_55%,#d3d1cb_100%)] shadow-[0_10px_20px_-8px_rgba(74,52,38,0.45)] transition group-hover:scale-105" />
              </span>
              <span className="block p-4">
                <span className="block font-display text-lg text-espresso">
                  {product.name}
                </span>
                <span className="mt-1 block text-sm text-muted">
                  {product.minWidth}–{product.maxWidth} cm ·{" "}
                  {formatPrice(product.basePrice)}’den başlayan
                </span>
                <span className="mt-3 inline-block rounded-full bg-espresso px-4 py-1.5 text-sm text-background">
                  Tasarlamaya başla
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
