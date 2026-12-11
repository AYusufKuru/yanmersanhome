import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/admin-ui";
import { blankOffer, OfferEditor } from "@/components/admin/offer-editor";
import { requireAdmin } from "@/lib/auth";
import { editorOptions } from "../editor-data";

export const metadata: Metadata = { title: "Yeni teklif" };
export const instant = false;

export default async function NewOfferPage() {
  await requireAdmin();
  const { products, categories } = await editorOptions();
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        back={{ href: "/admin/teklifler", label: "Teklifler" }}
        title="Yeni teklif"
        description="Türü seçin, kuralı yazın, hangi ürünlerde geçerli olacağını belirleyin. Sağdaki örnek sepet, kuralın mağazada nasıl hesaplanacağını gösterir."
      />
      <OfferEditor
        initial={blankOffer}
        products={products}
        categories={categories}
      />
    </section>
  );
}
