import { cache } from "react";
import "server-only";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCustomer } from "@/lib/account";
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

const wishlistSelect = {
  id: true,
  token: true,
  items: { orderBy: { createdAt: "desc" as const }, select: itemSelect },
};

/** Signed-in member's id, or null for a guest (admins shop as guests). */
async function wishlistOwner() {
  return (await getCustomer())?.id ?? null;
}

/**
 * The list this visitor may use: the cookie's list only when it belongs to
 * them (a member's own list, or an unowned list for a guest); otherwise a
 * member's latest list. Another account's list is never shown.
 */
async function findWishlist(owner: string | null) {
  const token = await currentToken();
  if (token) {
    const wishlist = await prisma.wishlist.findFirst({
      where: { token, userId: owner },
      select: wishlistSelect,
    });
    if (wishlist) {
      return wishlist;
    }
  }
  if (!owner) {
    return null;
  }
  return prisma.wishlist.findFirst({
    where: { userId: owner },
    orderBy: { updatedAt: "desc" },
    select: wishlistSelect,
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
const currentWishlist = cache(async () => findWishlist(await wishlistOwner()));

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
  const owner = await wishlistOwner();
  const existing = await findWishlist(owner);
  if (existing) {
    if ((await currentToken()) !== existing.token) {
      await writeWishlistCookie(existing.token);
    }
    return existing;
  }
  const token = randomBytes(32).toString("base64url");
  const wishlist = await prisma.wishlist.create({
    data: { token, userId: owner },
    select: wishlistSelect,
  });
  await writeWishlistCookie(token);
  return wishlist;
}

/**
 * Called right after a member signs in: a guest list in this browser joins
 * the member's list; another account's list is left alone.
 */
export async function adoptWishlist(userId: string) {
  const token = await currentToken();
  const guest = token
    ? await prisma.wishlist.findFirst({
        where: { token, userId: null },
        select: { id: true, items: { select: { productId: true } } },
      })
    : null;
  const own = await prisma.wishlist.findFirst({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, token: true },
  });

  if (!own) {
    if (guest) {
      await prisma.wishlist.update({
        where: { id: guest.id },
        data: { userId },
      });
    } else {
      (await cookies()).delete(wishlistCookieName);
    }
    return;
  }

  if (guest) {
    await prisma.$transaction([
      prisma.wishlistItem.createMany({
        data: guest.items.map((item) => ({
          wishlistId: own.id,
          productId: item.productId,
        })),
        skipDuplicates: true,
      }),
      prisma.wishlist.delete({ where: { id: guest.id } }),
    ]);
  }
  await writeWishlistCookie(own.token);
}

/** Called on sign-out: the next visitor of this browser starts empty. */
export async function forgetWishlist() {
  (await cookies()).delete(wishlistCookieName);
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
  const wishlist = await findWishlist(await wishlistOwner());
  if (!wishlist) {
    return;
  }
  await prisma.wishlistItem.deleteMany({
    where: { wishlistId: wishlist.id, productId },
  });
  refreshWishlist();
}
