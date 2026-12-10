import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { referencePrice } from "./price-history";

const day = (n: number) => new Date(Date.UTC(2026, 0, 1) + n * 86_400_000);

describe("referencePrice", () => {
  it("is null without earlier prices", () => {
    assert.equal(referencePrice([{ price: 100, at: day(0) }], 100), null);
  });

  it("uses the lowest price of the 30 days before the cut", () => {
    const points = [
      { price: 120, at: day(0) },
      { price: 110, at: day(20) },
      { price: 130, at: day(30) },
      { price: 90, at: day(40) },
    ];
    assert.equal(referencePrice(points, 90), 110);
  });

  it("counts the price already running when the window opened", () => {
    const points = [
      { price: 100, at: day(0) },
      { price: 80, at: day(60) },
    ];
    assert.equal(referencePrice(points, 80), 100);
  });

  it("ignores prices that ended before the window", () => {
    const points = [
      { price: 200, at: day(0) },
      { price: 95, at: day(10) },
      { price: 90, at: day(100) },
    ];
    assert.equal(referencePrice(points, 90), 95);
  });

  it("shows nothing when the price went up or the history is stale", () => {
    const up = [
      { price: 80, at: day(0) },
      { price: 100, at: day(10) },
    ];
    assert.equal(referencePrice(up, 100), null);
    assert.equal(referencePrice([{ price: 100, at: day(0) }], 90), null);
  });

  it("treats repeated equal rows as one price", () => {
    const points = [
      { price: 150, at: day(0) },
      { price: 100, at: day(5) },
      { price: 100, at: day(8) },
    ];
    assert.equal(referencePrice(points, 100), 150);
  });
});
