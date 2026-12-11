import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyOffers,
  offerLabel,
  ruleProblem,
  type OfferRule,
  type OfferUnitLine,
} from "./offer-rules";

const now = new Date("2026-12-11T12:00:00Z");

function rule(overrides: Partial<OfferRule> = {}): OfferRule {
  return {
    id: "r1",
    name: "",
    kind: "CHEAPEST_DISCOUNT",
    productIds: null,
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
    ...overrides,
  };
}

function line(
  unitKurus: number,
  quantity = 1,
  productId = `p${unitKurus}`,
  categoryId = "c1",
): OfferUnitLine {
  return { productId, categoryId, unitKurus, quantity };
}

describe("teklif motoru", () => {
  it("2 ürün alana ucuz olan %50 indirimli", () => {
    const result = applyOffers([line(100_000), line(60_000)], [rule()], now);
    assert.deepEqual(result.lineDiscounts, [0, 30_000]);
    assert.equal(result.applied[0]?.label, "2. ürüne %50 indirim");
  });

  it("4 üründe en ucuz 2 ürün indirimli olur", () => {
    const result = applyOffers(
      [line(100_000), line(80_000), line(50_000), line(30_000)],
      [rule()],
      now,
    );
    assert.deepEqual(result.lineDiscounts, [0, 0, 25_000, 15_000]);
  });

  it("aynı üründen 2 adet de teklife girer", () => {
    const result = applyOffers([line(40_000, 2)], [rule()], now);
    assert.deepEqual(result.lineDiscounts, [20_000]);
  });

  it("tek ürün teklife girmez", () => {
    const result = applyOffers([line(40_000)], [rule()], now);
    assert.deepEqual(result.lineDiscounts, [0]);
    assert.equal(result.applied.length, 0);
  });

  it("3 al 2 öde: en ucuz ürün bedava", () => {
    const result = applyOffers(
      [line(30_000), line(20_000), line(10_000)],
      [rule({ minQuantity: 3, rewardQuantity: 1, percent: 100 })],
      now,
    );
    assert.deepEqual(result.lineDiscounts, [0, 0, 10_000]);
    assert.equal(result.applied[0]?.label, "3 al 2 öde");
  });

  it("sipariş başına uygulama sınırını aşmaz", () => {
    const result = applyOffers(
      [line(10_000, 6)],
      [rule({ maxApplications: 1 })],
      now,
    );
    assert.deepEqual(result.lineDiscounts, [5_000]);
  });

  it("adet indirimi tüm uygun ürünlere uygulanır", () => {
    const result = applyOffers(
      [line(10_000, 2), line(20_000)],
      [rule({ kind: "QUANTITY_PERCENT", minQuantity: 3, percent: 10 })],
      now,
    );
    assert.deepEqual(result.lineDiscounts, [2_000, 2_000]);
  });

  it("set fiyatı en pahalı ürünlerle kurulur", () => {
    const result = applyOffers(
      [line(50_000), line(40_000), line(30_000), line(10_000)],
      [rule({ kind: "BUNDLE_PRICE", minQuantity: 3, amountKurus: 100_000 })],
      now,
    );
    const total = result.lineDiscounts.reduce((a, b) => a + b, 0);
    assert.equal(total, 20_000);
    assert.equal(result.lineDiscounts[3], 0);
  });

  it("set fiyatı pahalıya geliyorsa uygulanmaz", () => {
    const result = applyOffers(
      [line(10_000), line(10_000, 1, "px")],
      [rule({ kind: "BUNDLE_PRICE", minQuantity: 2, amountKurus: 30_000 })],
      now,
    );
    assert.equal(result.applied.length, 0);
  });

  it("tutar indirimi alt sınırı geçince uygulanır", () => {
    const fixed = rule({
      kind: "SPEND_DISCOUNT",
      minSubtotalKurus: 100_000,
      amountKurus: 15_000,
    });
    assert.equal(applyOffers([line(90_000)], [fixed], now).applied.length, 0);
    const hit = applyOffers(
      [line(60_000), line(60_000, 1, "px")],
      [fixed],
      now,
    );
    assert.equal(
      hit.lineDiscounts.reduce((a, b) => a + b, 0),
      15_000,
    );
    const percent = applyOffers(
      [line(200_000)],
      [
        rule({
          kind: "SPEND_DISCOUNT",
          minSubtotalKurus: 100_000,
          percent: 10,
        }),
      ],
      now,
    );
    assert.deepEqual(percent.lineDiscounts, [20_000]);
  });

  it("yalnızca seçili ürün ve kategorilere uygulanır", () => {
    const scoped = rule({
      productIds: new Set(["a"]),
      categoryIds: new Set(["mermer"]),
    });
    const result = applyOffers(
      [
        line(50_000, 1, "a", "ahsap"),
        line(40_000, 1, "b", "mermer"),
        line(10_000, 1, "c", "kisisel"),
      ],
      [scoped],
      now,
    );
    assert.deepEqual(result.lineDiscounts, [0, 20_000, 0]);
  });

  it("tarih dışında ve hatalı kurallar uygulanmaz", () => {
    const lines = [line(10_000, 2)];
    assert.equal(
      applyOffers(lines, [rule({ startsAt: new Date("2027-01-01") })], now)
        .applied.length,
      0,
    );
    assert.equal(
      applyOffers(lines, [rule({ endsAt: new Date("2026-12-01") })], now)
        .applied.length,
      0,
    );
    assert.equal(
      applyOffers(lines, [rule({ rewardQuantity: 2 })], now).applied.length,
      0,
    );
  });

  it("çakışan tekliflerde müşteriye en çok kazandıran önce uygulanır", () => {
    const result = applyOffers(
      [line(10_000, 2)],
      [rule({ id: "small", percent: 10 }), rule({ id: "big", percent: 50 })],
      now,
    );
    assert.deepEqual(result.lineDiscounts, [5_000]);
    assert.deepEqual(
      result.applied.map((offer) => offer.id),
      ["big"],
    );
  });

  it("kuponla birleşmeyen teklifin ürünlerini kupon dışında tutar", () => {
    const result = applyOffers(
      [line(10_000, 2)],
      [rule({ combinesWithCoupon: false })],
      now,
    );
    assert.equal(result.couponExcludedKurus, 15_000);
  });

  it("kural kontrolleri anlaşılır mesaj verir", () => {
    assert.equal(ruleProblem(rule()), null);
    assert.notEqual(ruleProblem(rule({ percent: 0 })), null);
    assert.notEqual(
      ruleProblem(rule({ kind: "BUNDLE_PRICE", amountKurus: null })),
      null,
    );
    assert.equal(
      offerLabel(rule({ name: "Yılbaşı fırsatı" })),
      "Yılbaşı fırsatı",
    );
  });
});
