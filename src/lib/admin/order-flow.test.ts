import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canSetStatus,
  deleteBlocker,
  restoresStock,
  takesStock,
} from "./order-flow";

describe("sipariş durumu", () => {
  it("yalnızca ileri gider", () => {
    assert.equal(canSetStatus("PENDING", "PAID"), true);
    assert.equal(canSetStatus("PAID", "PREPARING"), true);
    assert.equal(canSetStatus("PREPARING", "SHIPPED"), true);
    assert.equal(canSetStatus("SHIPPED", "DELIVERED"), true);
    assert.equal(canSetStatus("PAID", "PENDING"), false);
    assert.equal(canSetStatus("DELIVERED", "SHIPPED"), false);
  });

  it("iptal ve iadeden çıkışa izin vermez", () => {
    assert.equal(canSetStatus("CANCELLED", "PENDING"), false);
    assert.equal(canSetStatus("REFUNDED", "PAID"), false);
    assert.equal(canSetStatus("CANCELLED", "CANCELLED"), true);
  });

  it("iptali yalnızca ödeme öncesi hazırlıkta açar", () => {
    assert.equal(canSetStatus("PENDING", "CANCELLED"), true);
    assert.equal(canSetStatus("PAID", "CANCELLED"), true);
    assert.equal(canSetStatus("PREPARING", "CANCELLED"), true);
    assert.equal(canSetStatus("SHIPPED", "CANCELLED"), false);
    assert.equal(canSetStatus("DELIVERED", "CANCELLED"), false);
  });

  it("iade kaydını bekleyen siparişe yazmaz", () => {
    assert.equal(canSetStatus("PENDING", "REFUNDED"), false);
    assert.equal(canSetStatus("PAID", "REFUNDED"), true);
    assert.equal(canSetStatus("DELIVERED", "REFUNDED"), true);
  });

  it("ödenmiş siparişin iptali ve iadesi stoku geri alır", () => {
    assert.equal(restoresStock("PAID", "CANCELLED"), true);
    assert.equal(restoresStock("PREPARING", "CANCELLED"), true);
    assert.equal(restoresStock("DELIVERED", "REFUNDED"), true);
    assert.equal(restoresStock("PAID", "SHIPPED"), false);
  });

  it("ödenmemiş sipariş stok tutmaz, iptali stoku artırmaz", () => {
    assert.equal(restoresStock("PENDING", "CANCELLED"), false);
  });

  it("stok yalnızca ödeme yoluna geçerken düşer", () => {
    assert.equal(takesStock("PENDING", "PAID"), true);
    assert.equal(takesStock("PENDING", "PREPARING"), true);
    assert.equal(takesStock("PENDING", "CANCELLED"), false);
    assert.equal(takesStock("PAID", "PREPARING"), false);
    assert.equal(takesStock("PAID", "PAID"), false);
  });
});

it("yalnızca satışa dönüşmemiş sipariş silinir", () => {
  const now = new Date("2026-12-11T12:00:00Z");
  const payment = (
    status: "PENDING" | "SUCCEEDED" | "FAILED",
    providerRef: string | null = null,
    minutesAgo = 0,
  ) => ({
    status,
    providerRef,
    updatedAt: new Date(now.getTime() - minutesAgo * 60_000),
  });

  assert.equal(
    deleteBlocker(
      { status: "PENDING", payment: payment("PENDING"), history: ["PENDING"] },
      now,
    ),
    null,
  );
  assert.equal(
    deleteBlocker(
      {
        status: "CANCELLED",
        payment: payment("FAILED", "tok"),
        history: ["PENDING", "CANCELLED"],
      },
      now,
    ),
    null,
  );
  assert.notEqual(
    deleteBlocker(
      { status: "PAID", payment: payment("SUCCEEDED"), history: ["PAID"] },
      now,
    ),
    null,
  );
  // Paid by hand (bank transfer), then cancelled: still a sale record.
  assert.notEqual(
    deleteBlocker(
      {
        status: "CANCELLED",
        payment: payment("PENDING"),
        history: ["PENDING", "PAID", "CANCELLED"],
      },
      now,
    ),
    null,
  );
  // A card session started minutes ago may still report a charge.
  assert.notEqual(
    deleteBlocker(
      {
        status: "PENDING",
        payment: payment("PENDING", "tok", 5),
        history: ["PENDING"],
      },
      now,
    ),
    null,
  );
  assert.equal(
    deleteBlocker(
      {
        status: "PENDING",
        payment: payment("PENDING", "tok", 90),
        history: ["PENDING"],
      },
      now,
    ),
    null,
  );
});
