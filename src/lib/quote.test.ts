import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  quoteCart,
  type QuoteCoupon,
  type QuoteInput,
  type QuoteLine,
} from "./quote";
import type { OfferRule } from "./offer-rules";

const now = new Date("2026-11-13T12:00:00Z");

const halfOff: OfferRule = {
  id: "o1",
  name: "",
  kind: "QUANTITY_PERCENT",
  productIds: new Set(["p1"]),
  categoryIds: null,
  minQuantity: 2,
  rewardQuantity: 1,
  percent: 50,
  amountKurus: null,
  minSubtotalKurus: null,
  maxApplications: null,
  combinesWithCoupon: true,
  startsAt: null,
  endsAt: null,
};

function line(overrides: Partial<QuoteLine> = {}): QuoteLine {
  return {
    unitKurus: 189_000,
    quantity: 1,
    stock: 4,
    active: true,
    ...overrides,
  };
}

function coupon(overrides: Partial<QuoteCoupon> = {}): QuoteCoupon {
  return {
    type: "PERCENT",
    amount: 10,
    minSubtotalKurus: null,
    active: true,
    startsAt: null,
    endsAt: null,
    usageCount: 0,
    usageLimit: null,
    perUserCount: null,
    perUserLimit: null,
    ...overrides,
  };
}

function price(overrides: Partial<QuoteInput> = {}) {
  return quoteCart({
    lines: [line()],
    coupon: null,
    shippingFeeKurus: 4_900,
    freeShippingLimitKurus: 150_000,
    now,
    ...overrides,
  });
}

describe("sepet hesabı", () => {
  it("stoktan fazla adedi keser", () => {
    const result = price({ lines: [line({ quantity: 9, stock: 2 })] });
    assert.equal(result.lines[0]?.quantity, 2);
    assert.equal(result.subtotalKurus, 378_000);
  });

  it("yayında olmayan veya stoksuz satırı toplama katmaz", () => {
    const result = price({
      lines: [line({ active: false }), line({ stock: 0, unitKurus: 89_000 })],
    });
    assert.equal(result.subtotalKurus, 0);
    assert.equal(result.shippingKurus, 0);
    assert.equal(result.totalKurus, 0);
  });

  it("yüzde indirimi kuruşa yuvarlar ve ara toplamı aşmaz", () => {
    const result = price({
      lines: [line({ unitKurus: 1_001, stock: 1 })],
      coupon: coupon({ amount: 10 }),
      freeShippingLimitKurus: null,
    });
    assert.equal(result.discountKurus, 100);
    assert.equal(result.totalKurus, 901 + 4_900);
  });

  it("sabit kuponu sepet tutarıyla sınırlar", () => {
    const result = price({
      lines: [line({ unitKurus: 3_000 })],
      coupon: coupon({ type: "FIXED", amount: 5_000 }),
      shippingFeeKurus: 0,
      freeShippingLimitKurus: null,
    });
    assert.equal(result.discountKurus, 3_000);
    assert.equal(result.totalKurus, 0);
  });

  it("süresi dolan kuponu uygulamaz", () => {
    const result = price({
      coupon: coupon({ endsAt: new Date("2026-11-01T00:00:00Z") }),
      shippingFeeKurus: 0,
      freeShippingLimitKurus: null,
    });
    assert.equal(result.discountKurus, 0);
    assert.equal(result.couponMessage, "Bu kuponun süresi doldu.");
    assert.equal(result.totalKurus, 189_000);
  });

  it("indirimden sonraki tutar limite ulaşınca kargoyu sıfırlar", () => {
    const result = price({
      lines: [line({ unitKurus: 100_000 })],
      coupon: coupon({ amount: 10 }),
      shippingFeeKurus: 4_900,
      freeShippingLimitKurus: 90_000,
    });
    assert.equal(result.discountKurus, 10_000);
    assert.equal(result.shippingKurus, 0);
    assert.equal(result.totalKurus, 90_000);
  });

  it("adet dolunca teklif indirimini satıra uygular", () => {
    const result = price({
      lines: [
        line({
          unitKurus: 10_000,
          quantity: 2,
          stock: 4,
          productId: "p1",
          categoryId: "c1",
        }),
      ],
      offers: [halfOff],
      shippingFeeKurus: 0,
      freeShippingLimitKurus: null,
    });
    assert.equal(result.offerDiscountKurus, 10_000);
    assert.equal(result.discountKurus, 10_000);
    assert.equal(result.totalKurus, 10_000);
  });

  it("adet yetmezse teklifi uygulamaz", () => {
    const result = price({
      lines: [
        line({
          quantity: 1,
          productId: "p1",
          categoryId: "c1",
        }),
      ],
      offers: [halfOff],
      shippingFeeKurus: 0,
      freeShippingLimitKurus: null,
    });
    assert.equal(result.offerDiscountKurus, 0);
    assert.equal(result.totalKurus, 189_000);
  });

  it("kuponu tekliften sonraki tutara uygular", () => {
    const result = price({
      lines: [
        line({
          unitKurus: 10_000,
          quantity: 2,
          stock: 4,
          productId: "p1",
          categoryId: "c1",
        }),
      ],
      coupon: coupon({ amount: 10 }),
      offers: [halfOff],
      shippingFeeKurus: 0,
      freeShippingLimitKurus: null,
    });
    assert.equal(result.offerDiscountKurus, 10_000);
    assert.equal(result.couponDiscountKurus, 1_000);
    assert.equal(result.discountKurus, 11_000);
    assert.equal(result.totalKurus, 9_000);
  });

  it("kuponla birleşmeyen kampanyanın ürünlerine kupon uygulanmaz", () => {
    const result = price({
      lines: [
        line({
          unitKurus: 10_000,
          quantity: 2,
          productId: "p1",
          categoryId: "c1",
        }),
        line({ unitKurus: 5_000, productId: "p2", categoryId: "c1" }),
      ],
      coupon: coupon({ amount: 10 }),
      offers: [{ ...halfOff, combinesWithCoupon: false }],
      shippingFeeKurus: 0,
      freeShippingLimitKurus: null,
    });
    assert.equal(result.offerDiscountKurus, 10_000);
    assert.equal(result.couponDiscountKurus, 500);
    assert.equal(result.appliedOffers.length, 1);
  });

  it("limitin altında kargo ücretini ekler", () => {
    const result = price({
      lines: [line({ unitKurus: 50_000 })],
      shippingFeeKurus: 4_900,
      freeShippingLimitKurus: 90_000,
    });
    assert.equal(result.shippingKurus, 4_900);
    assert.equal(result.totalKurus, 54_900);
  });
});
