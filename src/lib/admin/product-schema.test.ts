import assert from "node:assert/strict";
import { test } from "node:test";
import { productSchema } from "@/lib/admin/schema";

const base = {
  name: "Traverten tepsi",
  slug: "",
  summary: "",
  description: "",
  details: "",
  price: "4200",
  compareAtPrice: "",
  defaultWidth: "",
  defaultHeight: "",
  areaIncrease: "0",
  areaDecrease: "0",
  sku: "TRV-01",
  stock: "3",
  status: "ACTIVE",
  featured: false,
  categoryId: "cat",
  seoTitle: "",
  seoDescription: "",
  externalSource: "",
  externalCarts: "",
  externalWishlists: "",
};

test("empty pre-discount price is stored as null", () => {
  const parsed = productSchema.parse(base);
  assert.equal(parsed.compareAtPrice, null);
});

test("pre-discount price above the price is kept", () => {
  const parsed = productSchema.parse({ ...base, compareAtPrice: "4999,90" });
  assert.equal(parsed.compareAtPrice, "4999.90");
});

test("pre-discount price must be above the price", () => {
  for (const compareAtPrice of ["4200", "3000", "abc"]) {
    const result = productSchema.safeParse({ ...base, compareAtPrice });
    assert.equal(result.success, false, compareAtPrice);
  }
});

test("external counts are optional and need a platform name", () => {
  const empty = productSchema.parse(base);
  assert.equal(empty.externalSource, null);
  assert.equal(empty.externalCarts, null);
  const named = productSchema.parse({
    ...base,
    externalSource: "Trendyol",
    externalWishlists: "1240",
  });
  assert.equal(named.externalWishlists, 1240);
  assert.equal(named.externalCarts, null);
  for (const patch of [
    { externalCarts: "12" },
    { externalSource: "Trendyol", externalCarts: "-1" },
    { externalSource: "Trendyol", externalCarts: "1.5" },
  ]) {
    assert.equal(productSchema.safeParse({ ...base, ...patch }).success, false);
  }
});
