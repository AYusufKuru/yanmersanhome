import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { customerStatusLabel } from "./order-status";
import { orderLead } from "./order-view";

describe("sipariş metni", () => {
  it("ödenmiş siparişte tahsilat yapılmadığını söyler", () => {
    assert.match(orderLead("PAID", false, true), /Gerçek tahsilat yapılmadı/);
  });

  it("kargoyu ve iptali durumuna göre ayırır", () => {
    assert.equal(orderLead("SHIPPED", false, true), "Sipariş kargoya verildi.");
    assert.equal(orderLead("CANCELLED", false, true), "Sipariş iptal edildi.");
    assert.match(orderLead("REFUNDED", false, true), /para iadesi yapılmaz/);
  });

  it("başarısız testi ödenmemiş sipariş olarak bırakır", () => {
    assert.match(orderLead("PENDING", true, true), /Sipariş ödenmedi/);
    assert.match(orderLead("PENDING", false, true), /para çekilmez/i);
  });

  it("canlı ödemede test ifadesi kullanmaz", () => {
    for (const status of ["PENDING", "PAID", "REFUNDED"] as const) {
      assert.doesNotMatch(orderLead(status, false, false), /test/i);
    }
    assert.doesNotMatch(orderLead("PENDING", true, false), /test/i);
  });
});

describe("müşteri durum etiketi", () => {
  it("test ödemesiyle ödenen siparişi test olarak adlandırır", () => {
    assert.equal(customerStatusLabel("PAID", "mock"), "Test ödemesi alındı");
    assert.equal(customerStatusLabel("PAID", "iyzico"), "Ödeme alındı");
    assert.equal(customerStatusLabel("SHIPPED", "mock"), "Kargoya verildi");
  });
});
