import { cache } from "react";
import "server-only";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  wishlistCookieName,
  wishlistMaxAgeSeconds,
} from "@/lib/wishlist-cookie";

export type WishlistLine = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  imageAlt: string;
  price: number;
  stock: number;
  available: boolean;
  /** Listed but out of stock: a back-in-stock alert makes sense. */
  soldOut: boolean;
};

const itemSelect = {
  product: {
    select: {
      id: true,
      slug: true,
      name: true,
      price: true,
      stock: true,
      status: true,
      images: {
        orderBy: { sortOrder: "asc" as const },
        take: 1,
        select: { url: true, alt: true },
      },
    },
  },
};

function toPrice(value: { toString(): string }) {
  return Number(value.toString());
}

async function loadWishlist(token: string | null) {
  if (!token) {
    return null;
  }
  return prisma.wishlist.findUnique({
    where: { token },
    select: {
      id: true,
      items: { orderBy: { createdAt: "desc" }, select: itemSelect },
    },
  });
}

async function writeWishlistCookie(token: string) {
  const jar = await cookies();
  jar.set(wishlistCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: wishlistMaxAgeSeconds,
  });
}

async function currentToken() {
  const jar = await cookies();
  return jar.get(wishlistCookieName)?.value ?? null;
}

// Read-only views share one load per request; mutations read fresh.
const currentWishlist = cache(async () => loadWishlist(await currentToken()));

function refreshWishlist() {
  revalidatePath("/", "layout");
}

export async function getWishlistCount() {
  const wishlist = await currentWishlist();
  return wishlist?.items.length ?? 0;
}

export async function savedProductIds() {
  const wishlist = await currentWishlist();
  return new Set(wishlist?.items.map((item) => item.product.id) ?? []);
}

export async function wishlistHas(productId: string) {
  const wishlist = await currentWishlist();
  if (!wishlist) {
    return false;
  }
  return wishlist.items.some((item) => item.product.id === productId);
}

export async function getWishlistView(): Promise<WishlistLine[]> {
  const wishlist = await currentWishlist();
  if (!wishlist) {
    return [];
  }
  return wishlist.items.map((item) => {
    const image = item.product.images[0];
    return {
      productId: item.product.id,
      slug: item.product.slug,
      name: item.product.name,
      image: image?.url ?? null,
      imageAlt: image?.alt || item.product.name,
      price: toPrice(item.product.price),
      stock: item.product.stock,
      available: item.product.status === "ACTIVE" && item.product.stock > 0,
      soldOut: item.product.status === "ACTIVE" && item.product.stock < 1,
    };
  });
}

async function getOrCreateWishlist() {
  const existing = await loadWishlist(await currentToken());
  if (existing) {
    return existing;
  }
  const token = randomBytes(32).toString("base64url");
  const wishlist = await prisma.wishlist.create({
    data: { token },
    select: {
      id: true,
      items: { orderBy: { createdAt: "desc" }, select: itemSelect },
    },
  });
  await writeWishlistCookie(token);
  return wishlist;
}

export async function toggleWishlist(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    select: { id: true },
  });
  if (!product) {
    return { error: "Bu ürün isteğe eklenemiyor.", saved: false };
  }

  const wishlist = await getOrCreateWishlist();
  const current = wishlist.items.find((item) => item.product.id === product.id);
  if (current) {
    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wishlist.id, productId: product.id },
    });
    refreshWishlist();
    return { saved: false };
  }

  await prisma.wishlistItem.create({
    data: { wishlistId: wishlist.id, productId: product.id },
  });
  refreshWishlist();
  return { saved: true };
}

export async function removeWishlistItem(productId: string) {
  const wishlist = await loadWishlist(await currentToken());
  if (!wishlist) {
    return;
  }
  await prisma.wishlistItem.deleteMany({
    where: { wishlistId: wishlist.id, productId },
  });
  refreshWishlist();
}
