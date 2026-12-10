import Link from "next/link";
import { ProductGrid } from "@/components/storefront/product-grid";
import { listRootCategories, suggestedProducts } from "@/lib/catalog";

/**
 * A way forward for dead ends (no search results, nothing buyable in the
 * cart): the shop's sections and a few products that are in stock.
 */
export async function Suggestions({ title }: { title: string }) {
  const [categories, products] = await Promise.all([
    listRootCategories(),
    suggestedProducts(3),
  ]);
  if (categories.length === 0 && products.length === 0) {
    return null;
  }

  return (
    <section className="mt-14 border-t border-line pt-10">
      <h2 className="font-display text-3xl text-espresso">{title}</h2>
      {categories.length > 0 ? (
        <ul className="mt-5 flex flex-wrap gap-2">
          {categories.map((category) => (
            <li key={category.slug}>
              <Link
                href={`/kategori/${category.slug}`}
                className="inline-flex h-10 items-center rounded-full border border-line bg-card px-4 text-sm text-espresso transition-colors hover:border-coffee"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {products.length > 0 ? (
        <div className="mt-8">
          <ProductGrid products={products} />
        </div>
      ) : null}
    </section>
  );
}
