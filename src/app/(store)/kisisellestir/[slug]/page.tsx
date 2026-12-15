import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Customizer } from "@/components/customizer/customizer";
import { findDemoProduct } from "@/lib/customizer/demo-product";
import { engravingFonts } from "../fonts";

type CustomizePageProps = {
  params: Promise<{ slug: string }>;
};

export const instant = false;

export async function generateMetadata({
  params,
}: CustomizePageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = findDemoProduct(slug);
  return {
    title: product ? `${product.name} · Kişiselleştir` : "Sayfa bulunamadı",
    // Demo with placeholder data: keep it out of search results.
    robots: { index: false, follow: false },
  };
}

export default async function CustomizePage({ params }: CustomizePageProps) {
  const { slug } = await params;
  const product = findDemoProduct(slug);
  if (!product) {
    notFound();
  }
  return <Customizer product={product} fonts={engravingFonts} />;
}
