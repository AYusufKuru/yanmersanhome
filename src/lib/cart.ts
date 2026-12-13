import { cache } from "react";
import "server-only";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCustomer } from "@/lib/account";
import { cartCookieName, cartMaxAgeSeconds } from "@/lib/cart-cookie";
import { emptyCart, type CartView, type CartViewLine } from "@/lib/cart-view";
import { loadOfferRules } from "@/lib/offer";
import { siteSettings } from "@/lib/legal-identity";
import { lira, quoteCart, type QuoteCoupon } from "@/lib/quote";
import { savedProductIds } from "@/lib/wishlist";
import {
  isMadeToOrder,
  resolveSize,
  unitLiraFromLabel,
  type AreaRates,
} from "@/lib/size-price";

const maxQuantity = 99;

type LoadedItem = {
  quantity: number;
  sizeLabel: string;
  product: {
    id: string;
    slug: string;
    name: string;
    price: { toString(): string };
    defaultWidth: number;
    defaultHeight: number;
    areaIncrease: { toString(): string };
    areaDecrease: { toString(): string };
    stock: number;
    status: "DRAFT" | "ACTIVE" | "ARCHIVED";
    categoryId: string;
    images: { url: string; alt: string }[];
  };
};

type LoadedCart = {
  id: string;
  userId: string | null;
  items: LoadedItem[];
  coupon: {
    id: string;
    code: string;
    type: "PERCENT" | "FIXED";
    amount: { toString(): string };
    minSubtotal: { toString(): string } | null;
    startsAt: Date | null;
    endsAt: Date | null;
    usageLimit: number | null;
    perUserLimit: number | null;
    active: boolean;
    _count: { usages: number };
  } | null;
};

function toKurus(value: { toString(): string } | number) {
  const [whole, frac = ""] = value.toString().split(".");
  const negative = whole.startsWith("-");
  const digits = whole.replace("-", "");
  const kurus = Number(digits) * 100 + Number((frac + "00").slice(0, 2));
  return negative ? -kurus : kurus;
}

function parseQuantity(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > maxQuantity) {
    return null;
  }
  return value;
}

const cartInclude = {
  items: {
    orderBy: { id: "asc" as const },
    select: {
      quantity: true,
      sizeLabel: true,
      product: {
        select: {
          id: true,
          slug: true,
          name: true,
          price: true,
          defaultWidth: true,
          defaultHeight: true,
          areaIncrease: true,
          areaDecrease: true,
          stock: true,
          status: true,
          categoryId: true,
          images: {
            orderBy: { sortOrder: "asc" as const },
            take: 1,
            select: { url: true, alt: true },
          },
        },
      },
    },
  },
  coupon: {
    select: {
      id: true,
      code: true,
      type: true,
      amount: true,
      minSubtotal: true,
      startsAt: true,
      endsAt: true,
      usageLimit: true,
      perUserLimit: true,
      active: true,
      _count: { select: { usages: true } },
    },
  },
};

async function shippingSettings() {
  const settings = await siteSettings();
  return {
    shippingFeeKurus: settings ? toKurus(settings.shippingFee) : 0,
    freeShippingLimitKurus: settings?.freeShippingLimit
      ? toKurus(settings.freeShippingLimit)
      : null,
  };
}

async function couponForQuote(cart: LoadedCart): Promise<QuoteCoupon | null> {
  const coupon = cart.coupon;
  if (!coupon) {
    return null;
  }
  let perUserCount: number | null = null;
  if (coupon.perUserLimit !== null && cart.userId) {
    perUserCount = await prisma.couponUsage.count({
      where: { couponId: coupon.id, userId: cart.userId },
    });
  }
  return {
    type: coupon.type,
    amount:
      coupon.type === "PERCENT"
        ? Number(coupon.amount.toString())
        : toKurus(coupon.amount),
    minSubtotalKurus: coupon.minSubtotal ? toKurus(coupon.minSubtotal) : null,
    active: coupon.active,
    startsAt: coupon.startsAt,
    endsAt: coupon.endsAt,
    usageCount: coupon._count.usages,
    usageLimit: coupon.usageLimit,
    perUserCount,
    perUserLimit: cart.userId ? coupon.perUserLimit : null,
  };
}

async function requestNow() {
  await connection();
  return new Date();
}

async function toView(cart: LoadedCart | null): Promise<CartView> {
  if (!cart || cart.items.length === 0) {
    return { ...emptyCart, couponCode: cart?.coupon?.code ?? null };
  }

  const [shipping, coupon, offers, savedIds] = await Promise.all([
    shippingSettings(),
    couponForQuote(cart),
    loadOfferRules(),
    savedProductIds(),
  ]);
  const quoted = quoteCart({
    lines: cart.items.map((item) => ({
      unitKurus: lineUnitKurus(item.product, item.sizeLabel),
      quantity: item.quantity,
      stock: item.product.stock,
      active: item.product.status === "ACTIVE",
      productId: item.product.id,
      categoryId: item.product.categoryId,
    })),
    coupon,
    offers,
    shippingFeeKurus: shipping.shippingFeeKurus,
    freeShippingLimitKurus: shipping.freeShippingLimitKurus,
    now: await requestNow(),
  });

  const lines: CartViewLine[] = cart.items.map((item, index) => {
    const priced = quoted.lines[index];
    const image = item.product.images[0];
    return {
      productId: item.product.id,
      slug: item.product.slug,
      name: item.product.name,
      image: image?.url ?? null,
      imageAlt: image?.alt || item.product.name,
      unitPrice: lira(lineUnitKurus(item.product, item.sizeLabel)),
      sizeLabel: item.sizeLabel,
      madeToOrder: isMadeToOrder(item.sizeLabel, areaRates(item.product)),
      quantity: priced?.quantity ?? 0,
      lineTotal: lira(priced?.lineKurus ?? 0),
      stock: item.product.stock,
      available: priced?.available ?? false,
      saved: savedIds.has(item.product.id),
    };
  });

  return {
    lines,
    subtotal: lira(quoted.subtotalKurus),
    discount: lira(quoted.discountKurus),
    shippingFee: lira(quoted.shippingKurus),
    total: lira(quoted.totalKurus),
    count: lines.reduce(
      (sum, line) => sum + (line.available ? line.quantity : 0),
      0,
    ),
    couponCode: cart.coupon?.code ?? null,
    couponMessage: cart.coupon ? quoted.couponMessage : null,
    offers: quoted.appliedOffers.map((offer) => ({
      label: offer.label,
      amount: lira(offer.discountKurus),
    })),
    couponDiscount: lira(quoted.couponDiscountKurus),
    shippingRate: lira(shipping.shippingFeeKurus),
    freeShippingLimit:
      shipping.freeShippingLimitKurus === null
        ? null
        : lira(shipping.freeShippingLimitKurus),
  };
}

const cartSelect = { id: true, token: true, userId: true, ...cartInclude };

/** Signed-in member's id, or null for a guest (admins shop as guests). */
async function cartOwner() {
  return (await getCustomer())?.id ?? null;
}

/**
 * The cart this visitor may use. The cookie's cart counts only when it
 * belongs to them: a member's own cart, or an unowned cart for a guest. A
 * member whose cookie points elsewhere gets their latest cart, so one
 * browser never shows another account's cart.
 */
async function findCart(owner: string | null) {
  const jar = await cookies();
  const token = jar.get(cartCookieName)?.value;
  if (token) {
    const cart = await prisma.cart.findFirst({
      where: { token, userId: owner },
      select: cartSelect,
    });
    if (cart) {
      return cart;
    }
  }
  if (!owner) {
    return null;
  }
  return prisma.cart.findFirst({
    where: { userId: owner },
    orderBy: { updatedAt: "desc" },
    select: cartSelect,
  });
}

/** Token of the visitor's own cart, for checkout. */
export async function activeCartToken(owner: string | null) {
  return (await findCart(owner))?.token ?? null;
}

export async function getFreeShippingLimit() {
  const settings = await prisma.siteSetting.findUnique({
    where: { id: "default" },
    select: { freeShippingLimit: true },
  });
  if (!settings?.freeShippingLimit) {
    return null;
  }
  const amount = Number(settings.freeShippingLimit.toString());
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

async function loadCartView() {
  return toView(await findCart(await cartOwner()));
}

// Deduplicated within one request (layout, metadata and page share it).
export const getCartView = cache(loadCartView);

async function writeCartCookie(token: string) {
  const jar = await cookies();
  jar.set(cartCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: cartMaxAgeSeconds,
  });
}

async function getOrCreateCart() {
  const owner = await cartOwner();
  const existing = await findCart(owner);
  if (existing) {
    const jar = await cookies();
    if (jar.get(cartCookieName)?.value !== existing.token) {
      await writeCartCookie(existing.token);
    }
    return existing;
  }

  const token = randomBytes(32).toString("base64url");
  const cart = await prisma.cart.create({
    data: { token, userId: owner },
    select: cartSelect,
  });
  await writeCartCookie(token);
  return cart;
}

/**
 * Called right after a member signs in. A guest cart in this browser moves
 * into the member's cart; a cart of another account is never touched or
 * shown. The cookie then points at the member's own cart.
 */
export async function adoptCart(userId: string) {
  const jar = await cookies();
  const token = jar.get(cartCookieName)?.value;
  const guest = token
    ? await prisma.cart.findFirst({
        where: { token, userId: null },
        select: {
          id: true,
          couponId: true,
          items: {
            select: { productId: true, sizeLabel: true, quantity: true },
          },
        },
      })
    : null;
  const own = await prisma.cart.findFirst({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      token: true,
      couponId: true,
      items: { select: { productId: true, sizeLabel: true, quantity: true } },
    },
  });

  if (!own) {
    if (guest) {
      await prisma.cart.update({ where: { id: guest.id }, data: { userId } });
    } else {
      jar.delete(cartCookieName);
    }
    return;
  }

  if (guest) {
    await prisma.$transaction(async (tx) => {
      for (const item of guest.items) {
        const current = own.items.find(
          (entry) =>
            entry.productId === item.productId &&
            entry.sizeLabel === item.sizeLabel,
        );
        const quantity = Math.min(
          maxQuantity,
          (current?.quantity ?? 0) + item.quantity,
        );
        await tx.cartItem.upsert({
          where: {
            cartId_productId_sizeLabel: {
              cartId: own.id,
              productId: item.productId,
              sizeLabel: item.sizeLabel,
            },
          },
          create: {
            cartId: own.id,
            productId: item.productId,
            sizeLabel: item.sizeLabel,
            quantity,
          },
          update: { quantity },
        });
      }
      if (!own.couponId && guest.couponId) {
        await tx.cart.update({
          where: { id: own.id },
          data: { couponId: guest.couponId },
        });
      }
      // Unpaid orders started from the guest cart now follow the member's
      // cart, so paying them still clears the right lines.
      await tx.order.updateMany({
        where: { cartId: guest.id },
        data: { cartId: own.id },
      });
      await tx.cart.delete({ where: { id: guest.id } });
    });
  }
  await writeCartCookie(own.token);
}

/** Called on sign-out: the next visitor of this browser starts empty. */
export async function forgetCart() {
  const jar = await cookies();
  jar.delete(cartCookieName);
}

function refreshCart() {
  revalidatePath("/", "layout");
}

function areaRates(product: {
  defaultWidth: number;
  defaultHeight: number;
  areaIncrease: { toString(): string };
  areaDecrease: { toString(): string };
}): AreaRates {
  return {
    defaultWidth: product.defaultWidth,
    defaultHeight: product.defaultHeight,
    areaIncrease: Number(product.areaIncrease.toString()),
    areaDecrease: Number(product.areaDecrease.toString()),
  };
}

function lineUnitKurus(product: LoadedItem["product"], sizeLabel: string) {
  return toKurus(
    unitLiraFromLabel(
      Number(product.price.toString()),
      sizeLabel,
      areaRates(product),
    ),
  );
}

export async function addProduct(
  slug: string,
  quantity: number,
  _sizeId: string | null = null,
  customSize: string | null = null,
) {
  const parsed = parseQuantity(quantity);
  if (!parsed) {
    return { error: "Adet geçersiz." };
  }

  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    select: {
      id: true,
      stock: true,
      defaultWidth: true,
      defaultHeight: true,
      areaIncrease: true,
      areaDecrease: true,
    },
  });
  if (!product || product.stock < 1) {
    return { error: "Bu ürün şu an sepete eklenemiyor." };
  }

  const chosen = resolveSize(customSize, areaRates(product));
  if ("error" in chosen) {
    return { error: chosen.error };
  }
  const sizeLabel = chosen.label;

  const cart = await getOrCreateCart();
  const current = cart.items.find(
    (item) => item.product.id === product.id && item.sizeLabel === sizeLabel,
  );
  const next = Math.min(product.stock, (current?.quantity ?? 0) + parsed);
  if (current && current.quantity >= product.stock) {
    return { error: "Stok kadar ekleyebilirsiniz." };
  }

  await prisma.cartItem.upsert({
    where: {
      cartId_productId_sizeLabel: {
        cartId: cart.id,
        productId: product.id,
        sizeLabel,
      },
    },
    create: {
      cartId: cart.id,
      productId: product.id,
      sizeId: null,
      sizeLabel,
      quantity: next,
    },
    update: { quantity: next, sizeId: null },
  });
  refreshCart();
  return {};
}

export async function setProductQuantity(
  productId: string,
  quantity: number,
  sizeLabel = "",
) {
  const cart = await findCart(await cartOwner());
  if (!cart) {
    return;
  }

  const where = { cartId: cart.id, productId, sizeLabel };
  if (!Number.isInteger(quantity) || quantity < 1) {
    await prisma.cartItem.deleteMany({ where });
  } else {
    const item = cart.items.find(
      (entry) =>
        entry.product.id === productId && entry.sizeLabel === sizeLabel,
    );
    if (!item) {
      return;
    }
    const next = Math.min(
      maxQuantity,
      quantity,
      Math.max(item.product.stock, 0),
    );
    if (next < 1 || item.product.status !== "ACTIVE") {
      await prisma.cartItem.deleteMany({ where });
    } else {
      await prisma.cartItem.update({
        where: { cartId_productId_sizeLabel: where },
        data: { quantity: next },
      });
    }
  }
  refreshCart();
}

export async function removeProduct(productId: string, sizeLabel = "") {
  await setProductQuantity(productId, 0, sizeLabel);
}

export async function applyCoupon(code: string) {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,32}$/.test(normalized)) {
    return { error: "Kupon kodu geçersiz." };
  }

  const cart = await findCart(await cartOwner());
  if (!cart || cart.items.length === 0) {
    return { error: "Kupon için sepette ürün olmalı." };
  }

  const coupon = await prisma.coupon.findUnique({
    where: { code: normalized },
    select: cartInclude.coupon.select,
  });
  if (!coupon) {
    return { error: "Kupon kodu geçersiz." };
  }

  const preview = await toView({ ...cart, coupon });
  if (preview.couponMessage) {
    return { error: preview.couponMessage };
  }

  await prisma.cart.update({
    where: { id: cart.id },
    data: { couponId: coupon.id },
  });
  refreshCart();
  return {};
}

export async function clearCoupon() {
  const cart = await findCart(await cartOwner());
  if (!cart) {
    return;
  }
  await prisma.cart.update({
    where: { id: cart.id },
    data: { couponId: null },
  });
  refreshCart();
}
