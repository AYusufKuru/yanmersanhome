export type CartViewLine = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  imageAlt: string;
  unitPrice: number;
  sizeLabel: string;
  /** Cut to the buyer's size: no right of withdrawal. */
  madeToOrder: boolean;
  quantity: number;
  lineTotal: number;
  stock: number;
  available: boolean;
  saved: boolean;
};

export type CartView = {
  lines: CartViewLine[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  count: number;
  couponCode: string | null;
  couponMessage: string | null;
  /** Campaigns that apply, each with its saving. */
  offers: { label: string; amount: number }[];
  couponDiscount: number;
  /** Shipping fee from settings, before any free-shipping rule. */
  shippingRate: number;
  /** Order total (after discounts) from which shipping is free. */
  freeShippingLimit: number | null;
};

export const emptyCart: CartView = {
  lines: [],
  subtotal: 0,
  discount: 0,
  shippingFee: 0,
  total: 0,
  count: 0,
  couponCode: null,
  couponMessage: null,
  offers: [],
  couponDiscount: 0,
  shippingRate: 0,
  freeShippingLimit: null,
};

/**
 * How far the cart is from free shipping, using the same rule as the quote:
 * the threshold applies to the total after discounts. Null when shipping is
 * already free for everyone or no threshold is set.
 */
export function freeShippingProgress(cart: CartView) {
  if (cart.shippingRate <= 0 || cart.freeShippingLimit === null) {
    return null;
  }
  const spent = Math.max(cart.subtotal - cart.discount, 0);
  const remaining = Math.max(cart.freeShippingLimit - spent, 0);
  return {
    remaining: Math.round(remaining * 100) / 100,
    ratio: Math.min(spent / cart.freeShippingLimit, 1),
  };
}
