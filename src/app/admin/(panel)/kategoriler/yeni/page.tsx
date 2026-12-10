import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/admin-ui";
import { createCategory } from "@/app/admin/(panel)/kategoriler/actions";
import { CategoryForm } from "@/components/admin/category-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Yeni kategori" };
export const instant = false;

export default async function NewCategoryPage() {
  await requireAdmin();
  const parents = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8 sm:px-6">
      <PageHeader
        back={{ href: "/admin/kategoriler", label: "Kategoriler" }}
        title={"Yeni kategori"}
      />
      <CategoryForm
        action={createCategory}
        parents={parents}
        submitLabel="Kategoriyi kaydet"
        purpose="create"
        values={{
          name: "",
          slug: "",
          description: "",
          sortOrder: parents.length + 1,
          parentId: "",
          seoTitle: "",
          seoDescription: "",
          image: "",
        }}
      />
    </section>
  );
}
