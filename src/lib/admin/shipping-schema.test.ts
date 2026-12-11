import assert from "node:assert/strict";
import { test } from "node:test";
import {
  optionalLimit,
  shippingSettingsSchema,
} from "@/lib/admin/shipping-schema";

test("shipping settings accept Turkish money input", () => {
  const parsed = shippingSettingsSchema.parse({
    shippingFee: "70",
    freeShippingLimit: "1.250,50",
    minOrderAmount: "",
  });
  assert.deepEqual(parsed, {
    shippingFee: "70",
    freeShippingLimit: "1250.50",
    minOrderAmount: "",
  });
});

test("shipping fee is required and must be a number", () => {
  const empty = shippingSettingsSchema.safeParse({
    shippingFee: "",
    freeShippingLimit: "",
    minOrderAmount: "",
  });
  assert.equal(empty.success, false);
  const bad = shippingSettingsSchema.safeParse({
    shippingFee: "-5",
    freeShippingLimit: "",
    minOrderAmount: "",
  });
  assert.equal(bad.success, false);
});

test("empty or zero limits are stored as not set", () => {
  assert.equal(optionalLimit(""), null);
  assert.equal(optionalLimit("0"), null);
  assert.equal(optionalLimit("800"), "800.00");
});
