import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isMadeToOrder } from "./size-price";

const rates = {
  defaultWidth: 90,
  defaultHeight: 45,
  areaIncrease: 0,
  areaDecrease: 0,
};

describe("siparişe özel ölçü", () => {
  it("standart ölçüyü stoktan gönderilen ürün sayar", () => {
    assert.equal(isMadeToOrder("90 x 45", rates), false);
    assert.equal(isMadeToOrder("", rates), false);
  });

  it("alıcının girdiği farklı ölçüyü siparişe özel sayar", () => {
    assert.equal(isMadeToOrder("100 x 45", rates), true);
    assert.equal(isMadeToOrder("90 x 60", rates), true);
  });
});
