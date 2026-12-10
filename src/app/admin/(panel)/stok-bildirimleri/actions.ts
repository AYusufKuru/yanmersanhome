"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { stockAlertIdSchema } from "@/lib/stock-alert-schema";

/** Removes one "Gelince haber ver" sign-up, e.g. when consent is withdrawn. */
export async function deleteStockAlert(formData: FormData) {
  await requireAdmin();
  const id = stockAlertIdSchema.safeParse(formData.get("id"));
  if (!id.success) {
    redirect("/admin/stok-bildirimleri?hata=gecersiz");
  }
  // deleteMany: a row already removed (mail sent, double click) is not an error.
  await prisma.stockAlert.deleteMany({ where: { id: id.data } });
  revalidatePath("/admin/stok-bildirimleri");
  redirect("/admin/stok-bildirimleri?bildirim=silindi");
}
