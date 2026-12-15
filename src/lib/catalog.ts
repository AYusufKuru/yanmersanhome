import { cache } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import {
  emptyFeedback,
  feedbackStats,
  type ProductFeedback,
} from "@/lib/feedback";
import { fuzzyMatches } from "@/lib/fuzzy";
import { referencePrice } from "@/lib/price-history";

export type StoreCategory = {
  slug: string;
  name: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  details: string;
  price: number;
  /**
   * Pre-discount price: typed in by the admin, otherwise the lowest price of
   * the 30 days before the current one, if higher.
   */
  compareAtPrice: number | null;
  /** Interest copied from another platform; shown only with its name. */
  external: { source: string; carts: number; wishlists: number } | null;
  stock: number;
  sku: string;
  featured: boolean;
  image: string | null;
  imageAlt: string;
  images: { url: string; alt: string }[];
  categorySlug: string;
  categoryName: string;
  seoTitle: string | null;
  seoDescription: string | null;
  ratingAverage: number | null;
  reviewCount: number;
  questionCount: number;
};

const perCategory = 3;
const homePerCategory = 8;

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  details: string;
  price: { toString(): string };
  compareAtPrice: { toString(): string } | null;
  externalSource: string | null;
  externalCarts: number | null;
  externalWishlists: number | null;
  stock: number;
  sku: string;
  featured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryId: string;
  category: { slug: string; name: string };
  images: { url: string; alt: string }[];
};

const productSelect = {
  id: true,
  slug: true,
  name: true,
  summary: true,
  description: true,
  details: true,
  price: true,
  compareAtPrice: true,
  externalSource: true,
  externalCarts: true,
  externalWishlists: true,
  stock: true,
  sku: true,
  featured: true,
  seoTitle: true,
  seoDescription: true,
  categoryId: true,
  category: { select: { slug: true, name: true } },
  images: {
    orderBy: { sortOrder: "asc" as const },
    select: { url: true, alt: true },
  },
};

function money(value: { toString(): string } | null) {
  if (!value) {
    return null;
  }
  const amount = Number(value.toString());
  return Number.isFinite(amount) ? amount : null;
}

/**
 * Placeholder alt texts ("Ürün görseli") tell search engines and screen
 * readers nothing; treat them as empty so the product name is used instead.
 */
const placeholderAlt =
  /^(ürün\s*)?(görsel(i)?|resim|fotoğraf|image|photo)(\s*\d+)?$/iu;

function usefulAlt(alt: string) {
  const clean = alt.trim();
  return placeholderAlt.test(clean) ? "" : clean;
}

function toProduct(
  row: ProductRow,
  feedback: ProductFeedback,
  compareAtPrice: number | null,
): StoreProduct {
  const images = row.images
    .filter((image) => image.url)
    .map((image) => ({ url: image.url, alt: usefulAlt(image.alt) }));
  const first = images[0];
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    description: row.description,
    details: row.details,
    price: money(row.price) ?? 0,
    compareAtPrice,
    external: row.externalSource
      ? {
          source: row.externalSource,
          carts: row.externalCarts ?? 0,
          wishlists: row.externalWishlists ?? 0,
        }
      : null,
    stock: row.stock,
    sku: row.sku,
    featured: row.featured,
    image: first?.url ?? null,
    imageAlt: first?.alt || row.name,
    images,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    ratingAverage: feedback.ratingAverage,
    reviewCount: feedback.reviewCount,
    questionCount: feedback.questionCount,
  };
}

/**
 * Buyable products first, sold-out ones after them. Stable, so the database
 * order (featured, then oldest) is kept inside each group.
 */
export function inStockFirst<T extends { stock: number }>(rows: T[]) {
  return [...rows].sort(
    (left, right) => Number(right.stock > 0) - Number(left.stock > 0),
  );
}

/** The pre-discount price the admin typed in, when it is above the price. */
function typedCompare(row: ProductRow) {
  const typed = money(row.compareAtPrice);
  const price = money(row.price) ?? 0;
  return typed !== null && typed > price ? typed : null;
}

/**
 * Old prices: the one typed in by the admin, otherwise the recorded history
 * (see referencePrice).
 */
async function referencePrices(rows: ProductRow[]) {
  const history = await prisma.productPrice.findMany({
    where: { productId: { in: rows.map((row) => row.id) } },
    orderBy: { createdAt: "asc" },
    select: { productId: true, price: true, createdAt: true },
  });
  const points = new Map<string, { price: number; at: Date }[]>();
  for (const row of history) {
    const list = points.get(row.productId) ?? [];
    list.push({ price: Number(row.price.toString()), at: row.createdAt });
    points.set(row.productId, list);
  }
  return new Map(
    rows.map((row) => [
      row.id,
      typedCompare(row) ??
        referencePrice(points.get(row.id) ?? [], money(row.price) ?? 0),
    ]),
  );
}

async function present(rows: ProductRow[]) {
  const [stats, references] = await Promise.all([
    feedbackStats(rows.map((row) => row.id)),
    referencePrices(rows),
  ]);
  return rows.map((row) =>
    toProduct(
      row,
      stats.get(row.id) ?? emptyFeedback,
      references.get(row.id) ?? null,
    ),
  );
}

export function categoryLabel(name: string) {
  return name.replace(/\s+ürünler$/iu, "");
}

async function loadRootCategories(): Promise<StoreCategory[]> {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      slug: true,
      name: true,
      description: true,
      seoTitle: true,
      seoDescription: true,
    },
  });
}

// Deduplicated within one request (layout, metadata and page share it).
export const listRootCategories = cache(loadRootCategories);

function pickRandom<T>(items: T[], count: number) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swap] as T;
    copy[swap] = current as T;
  }
  return copy.slice(0, count);
}

async function productsByRoot() {
  const [roots, rows, nodes] = await Promise.all([
    listRootCategories(),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
      select: productSelect,
    }),
    prisma.category.findMany({
      select: { id: true, parentId: true, slug: true },
    }),
  ]);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const categoryOf = new Map(rows.map((row) => [row.slug, row.categoryId]));

  function rootSlug(categoryId: string) {
    let current = byId.get(categoryId);
    const seen = new Set<string>();
    while (current?.parentId && !seen.has(current.id)) {
      seen.add(current.id);
      const parent = byId.get(current.parentId);
      if (!parent) {
        break;
      }
      current = parent;
    }
    return current?.slug ?? "";
  }

  const groups = new Map(
    roots.map((root) => [root.slug, [] as StoreProduct[]]),
  );
  for (const product of await present(inStockFirst(rows))) {
    const categoryId = categoryOf.get(product.slug);
    if (!categoryId) {
      continue;
    }
    groups.get(rootSlug(categoryId))?.push(product);
  }

  return { roots, groups };
}

export async function mixedActiveProducts() {
  const { roots, groups } = await productsByRoot();
  const mixed: StoreProduct[] = [];
  for (let index = 0; index < perCategory; index += 1) {
    for (const root of roots) {
      const product = groups.get(root.slug)?.[index];
      if (product) {
        mixed.push(product);
      }
    }
  }
  return mixed;
}

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  image: string;
  imageAlt: string;
  href: string;
};

export async function heroSlides() {
  await connection();
  const products = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      featured: true,
      // The hero only promotes products a customer can buy right now.
      stock: { gt: 0 },
      images: { some: {} },
    },
    orderBy: { updatedAt: "desc" },
    take: 8,
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      category: { select: { name: true } },
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { url: true, alt: true },
      },
    },
  });

  return products.flatMap((product) => {
    const image = product.images[0];
    if (!image) {
      return [];
    }
    return [
      {
        id: product.id,
        eyebrow: product.category.name,
        title: product.name,
        text: product.summary,
        image: image.url,
        imageAlt: image.alt || product.name,
        href: `/urun/${product.slug}`,
      },
    ];
  });
}

export async function homeCategoryRows() {
  await connection();
  const { roots, groups } = await productsByRoot();
  return roots.flatMap((root) => {
    const products = (groups.get(root.slug) ?? []).slice(0, homePerCategory);
    if (products.length === 0) {
      return [];
    }
    return [{ slug: root.slug, name: root.name, products }];
  });
}

async function loadStoreCategory(slug: string) {
  // Independent reads: fetch the category and the tree in parallel.
  const [category, nodes] = await Promise.all([
    prisma.category.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        seoTitle: true,
        seoDescription: true,
      },
    }),
    prisma.category.findMany({
      select: { id: true, parentId: true },
    }),
  ]);
  if (!category) {
    return null;
  }
  const ids = [category.id];
  let grew = true;
  while (grew) {
    grew = false;
    for (const node of nodes) {
      if (
        node.parentId &&
        ids.includes(node.parentId) &&
        !ids.includes(node.id)
      ) {
        ids.push(node.id);
        grew = true;
      }
    }
  }

  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", categoryId: { in: ids } },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
    select: productSelect,
  });

  return {
    category: {
      slug: category.slug,
      name: category.name,
      description: category.description,
      seoTitle: category.seoTitle,
      seoDescription: category.seoDescription,
    },
    products: await present(inStockFirst(rows)),
  };
}

// Deduplicated within one request (layout, metadata and page share it).
export const getStoreCategory = cache(loadStoreCategory);

export type ProductVariant = {
  slug: string;
  label: string;
  image: string | null;
  inStock: boolean;
};

/** Published products of one variant group, in the order they were added. */
async function productVariants(group: string): Promise<ProductVariant[]> {
  const rows = await prisma.product.findMany({
    where: { variantGroup: group, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    select: {
      slug: true,
      name: true,
      variantLabel: true,
      stock: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
    },
  });
  return rows.map((row) => ({
    slug: row.slug,
    label: row.variantLabel || row.name,
    image: row.images[0]?.url || null,
    inStock: row.stock > 0,
  }));
}

async function loadActiveProduct(slug: string) {
  const row = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    select: {
      ...productSelect,
      defaultWidth: true,
      defaultHeight: true,
      areaIncrease: true,
      areaDecrease: true,
      variantGroup: true,
    },
  });
  if (!row) {
    return null;
  }

  const relatedRows = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      categoryId: row.categoryId,
      slug: { not: row.slug },
    },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
    take: 12,
    select: productSelect,
  });

  const listed = await present([row, ...inStockFirst(relatedRows).slice(0, 3)]);
  const product = listed[0];
  if (!product) {
    return null;
  }

  const variants = row.variantGroup
    ? await productVariants(row.variantGroup)
    : [];

  return {
    product,
    categoryId: row.categoryId,
    // A lone member (the others unpublished) needs no picker.
    variants: variants.length > 1 ? variants : [],
    related: listed.slice(1),
    sizing: {
      defaultWidth: row.defaultWidth,
      defaultHeight: row.defaultHeight,
      areaIncrease: Number(row.areaIncrease.toString()),
      areaDecrease: Number(row.areaDecrease.toString()),
    },
  };
}

// Deduplicated within one request (layout, metadata and page share it).
export const getActiveProduct = cache(loadActiveProduct);

export async function searchActiveProducts(query: string) {
  const needle = query.trim().slice(0, 80);
  if (!needle) {
    return { products: await mixedActiveProducts(), approximate: false };
  }

  const rows = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { name: { contains: needle, mode: "insensitive" } },
        { summary: { contains: needle, mode: "insensitive" } },
        { description: { contains: needle, mode: "insensitive" } },
        { sku: { contains: needle, mode: "insensitive" } },
        { category: { name: { contains: needle, mode: "insensitive" } } },
      ],
    },
    orderBy: [{ featured: "desc" }, { name: "asc" }],
    take: 24,
    select: productSelect,
  });
  if (rows.length > 0) {
    return { products: await present(inStockFirst(rows)), approximate: false };
  }

  // Nothing exact: forgive small typos ("mermr", "cevz"). The catalogue is
  // small, so names and categories are compared in memory.
  const all = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ featured: "desc" }, { name: "asc" }],
    select: productSelect,
  });
  const close = all
    .filter((row) =>
      fuzzyMatches(needle, `${row.name} ${row.category.name} ${row.summary}`),
    )
    .slice(0, 24);
  return { products: await present(inStockFirst(close)), approximate: true };
}

/**
 * Active products whose name or slug carries one of the given words, for
 * topic landing pages (e.g. "nişan" for /nisan-tepsisi). Buyable first.
 */
export async function topicProducts(nameWords: string[], slugWords: string[]) {
  const rows = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        ...nameWords.map((word) => ({
          name: { contains: word, mode: "insensitive" as const },
        })),
        ...slugWords.map((word) => ({ slug: { contains: word } })),
      ],
    },
    orderBy: [{ featured: "desc" }, { createdAt: "asc" }],
    select: productSelect,
  });
  return present(inStockFirst(rows));
}

/**
 * A few buyable products for dead ends (no search results, nothing left in
 * the cart): featured first, then the most recently updated.
 */
export async function suggestedProducts(limit = 4) {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", stock: { gt: 0 } },
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    take: limit,
    select: productSelect,
  });
  return present(rows);
}
