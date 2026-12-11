import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/admin/admin-ui";
import { OfferEditor } from "@/components/admin/offer-editor";
import { requireAdmin } from "@/lib/auth";
import { editorOptions, offerValues } from "../editor-data";

export const metadata: Metadata = { title: "Teklifi düzenle" };
export const instant = false;

export default async function EditOfferPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [values, options] = await Promise.all([
    offerValues(id),
    editorOptions(),
  ]);
  if (!values) {
    notFound();
  }
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        back={{ href: "/admin/teklifler", label: "Teklifler" }}
        title="Teklifi düzenle"
        description="Değişiklik kaydedilince sepetlere hemen yansır. Verilmiş siparişlerin tutarı değişmez."
      />
      <OfferEditor
        initial={values}
        products={options.products}
        categories={options.categories}
      />
    </section>
  );
}
