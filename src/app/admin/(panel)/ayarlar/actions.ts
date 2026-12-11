"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  optionalLimit,
  shippingSettingsSchema,
} from "@/lib/admin/shipping-schema";

export type ShippingFormState = { error?: string; saved?: number };

export async function saveShippingSettings(
  _state: ShippingFormState,
  formData: FormData,
): Promise<ShippingFormState> {
  await requireAdmin();
  const parsed = shippingSettingsSchema.safeParse({
    shippingFee: formData.get("shippingFee") ?? "",
    freeShippingLimit: formData.get("freeShippingLimit") ?? "",
    minOrderAmount: formData.get("minOrderAmount") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Bilgiler geçersiz." };
  }

  const data = {
    shippingFee: Number(parsed.data.shippingFee).toFixed(2),
    freeShippingLimit: optionalLimit(parsed.data.freeShippingLimit),
    minOrderAmount: optionalLimit(parsed.data.minOrderAmount),
  };
  await prisma.siteSetting.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });

  // Cart, checkout, product pages, the assurance strip and legal texts all
  // read these values.
  revalidatePath("/", "layout");
  return { saved: Date.now() };
}
