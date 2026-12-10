"use server";

import { redirect } from "next/navigation";
import {
  addProduct,
  applyCoupon,
  clearCoupon,
  removeProduct,
  setProductQuantity,
} from "@/lib/cart";

export type CartFormState = { error?: string; added?: boolean };

export async function addToCart(
  _state: CartFormState,
  formData: FormData,
): Promise<CartFormState> {
  const slug = String(formData.get("slug") ?? "");
  const quantity = Number(formData.get("quantity"));
  const sizeId = String(formData.get("sizeId") ?? "").trim();
  const customSize = String(formData.get("customSize") ?? "").trim();
  const intent = String(formData.get("intent") ?? "cart");
  const result = await addProduct(
    slug,
    quantity,
    sizeId || null,
    customSize || null,
  );
  if (result.error) {
    return { error: result.error };
  }
  if (intent === "buy") {
    redirect("/odeme");
  }
  return { added: true };
}

export async function updateCartQuantity(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const quantity = Number(formData.get("quantity"));
  const sizeLabel = String(formData.get("sizeLabel") ?? "");
  await setProductQuantity(productId, quantity, sizeLabel);
}

export async function removeFromCart(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const sizeLabel = String(formData.get("sizeLabel") ?? "");
  await removeProduct(productId, sizeLabel);
}

export async function submitCoupon(
  _state: CartFormState,
  formData: FormData,
): Promise<CartFormState> {
  const result = await applyCoupon(String(formData.get("code") ?? ""));
  return result.error ? { error: result.error } : {};
}

export async function removeCoupon() {
  await clearCoupon();
}
