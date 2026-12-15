import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { firstTooLong, productLimits } from "./product-limits";
import { productSchema } from "./schema";

const base = {
  name: "Deneme ürün",
  slug: "",
  summary: "",
  description: "",
  details: "",
  price: "499",
  compareAtPrice: "",
  defaultWidth: "",
  defaultHeight: "",
  areaIncrease: "0",
  areaDecrease: "0",
  sku: "ABC-1",
  stock: "5",
  status: "ACTIVE",
  featured: false,
  categoryId: "kategori",
  seoTitle: "",
  seoDescription: "",
  externalSource: "",
  externalCarts: null,
  externalWishlists: null,
};

describe("ürün metin sınırları", () => {
  it("sınırdaki metni kabul eder", () => {
    const summary = "a".repeat(productLimits.summary.max);
    assert.equal(firstTooLong({ summary }), null);
    assert.equal(productSchema.safeParse({ ...base, summary }).success, true);
  });

  it("uzun kısa açıklamayı Türkçe mesajla reddeder", () => {
    const summary = "a".repeat(productLimits.summary.max + 1);
    const expected = "Kısa açıklama en fazla 300 karakter olabilir.";
    assert.equal(firstTooLong({ summary }), expected);
    const parsed = productSchema.safeParse({ ...base, summary });
    assert.equal(parsed.success, false);
    assert.equal(parsed.error?.issues[0]?.message, expected);
  });

  it("açıklama ve stok sınırını Türkçe bildirir", () => {
    const description = "a".repeat(productLimits.description.max + 1);
    assert.equal(
      productSchema.safeParse({ ...base, description }).error?.issues[0]
        ?.message,
      "Açıklama en fazla 8.000 karakter olabilir.",
    );
    assert.equal(
      productSchema.safeParse({ ...base, stock: "2000000" }).error?.issues[0]
        ?.message,
      "Stok en fazla 1.000.000 olabilir.",
    );
  });

  it("platform sayılarında boşu kabul eder, büyüğü adıyla bildirir", () => {
    const empty = productSchema.safeParse({
      ...base,
      externalWishlists: "",
      externalCarts: "",
    });
    assert.equal(empty.success, true);
    const big = productSchema.safeParse({
      ...base,
      externalSource: "Trendyol",
      externalWishlists: "120",
      externalCarts: "99999999",
    });
    assert.equal(
      big.error?.issues[0]?.message,
      "Sepet sayısı en fazla 10.000.000 olabilir.",
    );
  });
});
