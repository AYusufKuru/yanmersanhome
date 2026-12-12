import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      select: { slug: true, updatedAt: true },
    }),
    prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: {
        slug: true,
        updatedAt: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 5,
          select: { url: true },
        },
      },
    }),
  ]);
  const newest = [...categories, ...products].reduce<Date | undefined>(
    (latest, row) =>
      !latest || row.updatedAt > latest ? row.updatedAt : latest,
    undefined,
  );

  return [
    {
      url: absoluteUrl("/"),
      lastModified: newest,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/nisan-tepsisi"),
      lastModified: newest,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...[
      "/iletisim",
      "/hakkimizda",
      "/teslimat-iade",
      "/gizlilik",
      "/kvkk",
      "/on-bilgilendirme",
      "/mesafeli-satis",
    ].map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
    ...categories.map((category) => ({
      url: absoluteUrl(`/kategori/${category.slug}`),
      lastModified: category.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...products.map((product) => ({
      url: absoluteUrl(`/urun/${product.slug}`),
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: product.images.map((image) => absoluteUrl(image.url)),
    })),
  ];
}
