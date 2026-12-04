"use server";

import { redirect } from "next/navigation";
import { addProduct } from "@/lib/cart";
import { removeWishlistItem, toggleWishlist } from "@/lib/wishlist";

export type WishlistState = { saved: boolean; error?: string };

export async function toggleSaved(
  _state: WishlistState,
  formData: FormData,
): Promise<WishlistState> {
  const result = await toggleWishlist(String(formData.get("slug") ?? ""));
  return { saved: result.saved, error: result.error };
}

export async function removeSaved(formData: FormData) {
  await removeWishlistItem(String(formData.get("productId") ?? ""));
}

export async function addSavedToCart(formData: FormData) {
  const result = await addProduct(String(formData.get("slug") ?? ""), 1);
  if (result.error) {
    redirect("/istek-listesi");
  }
  redirect("/sepet");
}
