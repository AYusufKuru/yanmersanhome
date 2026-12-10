import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyCart, freeShippingProgress } from "./cart-view";

const cart = (subtotal: number, discount = 0) => ({
  ...emptyCart,
  subtotal,
  discount,
  count: 1,
  shippingRate: 150,
  freeShippingLimit: 5000,
});

test("free-shipping gap uses the total after discounts", () => {
  assert.deepEqual(freeShippingProgress(cart(4200)), {
    remaining: 800,
    ratio: 0.84,
  });
  assert.deepEqual(freeShippingProgress(cart(5200, 400)), {
    remaining: 200,
    ratio: 0.96,
  });
});

test("reached threshold reports nothing left", () => {
  assert.deepEqual(freeShippingProgress(cart(6000)), {
    remaining: 0,
    ratio: 1,
  });
});

test("no nudge without a fee or a threshold", () => {
  assert.equal(
    freeShippingProgress({ ...cart(100), freeShippingLimit: null }),
    null,
  );
  assert.equal(freeShippingProgress({ ...cart(100), shippingRate: 0 }), null);
});
