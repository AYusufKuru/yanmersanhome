import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";
import { amountToKurus } from "./amount";
import {
  basketForTotal,
  checkoutResultSigned,
  iyzicoAuthorization,
  iyzicoPrice,
  iyzicoSignature,
  isIyzicoPageUrl,
  priceToKurus,
} from "./iyzico-sign";

const secret = "iyzico-test-secret";

describe("iyzico yetkilendirme", () => {
  it("IYZWSv2 başlığı rastgele değer + yol + gövdeyi imzalar", () => {
    const header = iyzicoAuthorization(
      "api",
      secret,
      "/payment/test",
      '{"a":1}',
      "rnd",
    );
    assert.match(header, /^IYZWSv2 /);
    const decoded = Buffer.from(header.slice(8), "base64").toString();
    const expected = createHmac("sha256", secret)
      .update('rnd/payment/test{"a":1}')
      .digest("hex");
    assert.equal(decoded, `apiKey:api&randomKey:rnd&signature:${expected}`);
  });
});

describe("iyzico sonuç imzası", () => {
  const result = {
    status: "success",
    paymentStatus: "SUCCESS",
    paymentId: "22416035",
    currency: "TRY",
    basketId: "order1",
    conversationId: "order1",
    paidPrice: 750,
    price: 750,
    token: "tok-123",
    fraudStatus: 1,
  };
  const signed = {
    ...result,
    signature: iyzicoSignature(
      ["SUCCESS", "22416035", "TRY", "order1", "order1", 750, 750, "tok-123"],
      secret,
    ),
  };

  it("doğru imzayı kabul eder", () => {
    assert.equal(checkoutResultSigned(signed, secret), true);
  });

  it("değişen tutarı, eksik alanı ve yanlış anahtarı reddeder", () => {
    assert.equal(
      checkoutResultSigned({ ...signed, paidPrice: 1 }, secret),
      false,
    );
    assert.equal(
      checkoutResultSigned({ ...signed, paymentStatus: "FAILURE" }, secret),
      false,
    );
    assert.equal(
      checkoutResultSigned({ ...signed, token: undefined }, secret),
      false,
    );
    assert.equal(checkoutResultSigned(result, secret), false);
    assert.equal(checkoutResultSigned(signed, "baska-anahtar"), false);
  });
});

describe("iyzico tutarları", () => {
  it("kuruşu iyzico biçimine çevirir", () => {
    assert.equal(iyzicoPrice(75000), "750.0");
    assert.equal(iyzicoPrice(1250), "12.5");
    assert.equal(iyzicoPrice(99), "0.99");
    assert.equal(iyzicoPrice(105), "1.05");
    assert.throws(() => iyzicoPrice(1.5));
  });

  it("iyzico tutarını ve Decimal tutarı kuruşa çevirir", () => {
    assert.equal(priceToKurus(750), 75000);
    assert.equal(priceToKurus("12.5"), 1250);
    assert.equal(priceToKurus(0.1 + 0.2), 30);
    assert.ok(Number.isNaN(priceToKurus(undefined)));
    assert.equal(amountToKurus("750.5"), 75050);
    assert.equal(amountToKurus("12.05"), 1205);
  });
});

describe("iyzico sepeti", () => {
  const lines = [
    { id: "a", name: "A", kurus: 50000 },
    { id: "b", name: "B", kurus: 25000 },
    { id: "c", name: "C", kurus: 1 },
  ];
  const sum = (items: { kurus: number }[]) =>
    items.reduce((total, line) => total + line.kurus, 0);

  it("indirimsiz sepete kargoyu ekler", () => {
    const basket = basketForTotal(lines, 4990, 79991);
    assert.equal(sum(basket), 79991);
    assert.equal(basket.at(-1)?.id, "kargo");
  });

  it("indirimi ürünlere dağıtır, toplam birebir tutar", () => {
    for (const discount of [1, 333, 7501, 74999, 75000]) {
      const total = 75001 - discount + 4990;
      const basket = basketForTotal(lines, 4990, total);
      assert.equal(sum(basket), total);
      assert.ok(basket.every((line) => line.kurus > 0));
    }
  });

  it("tutmayan toplamı ve sıfır siparişi reddeder", () => {
    assert.throws(() => basketForTotal(lines, 0, 80000));
    assert.throws(() => basketForTotal(lines, 0, 0));
  });
});

describe("isIyzicoPageUrl", () => {
  it("accepts iyzico's hosted page without a slash before the query", () => {
    assert.ok(isIyzicoPageUrl("https://cpp.iyzipay.com?token=abc&lang=tr"));
    assert.ok(
      isIyzicoPageUrl("https://sandbox-cpp.iyzipay.com/?token=abc&lang=tr"),
    );
  });

  it("rejects other hosts, plain http and non-strings", () => {
    assert.ok(!isIyzicoPageUrl("http://cpp.iyzipay.com?token=abc"));
    assert.ok(!isIyzicoPageUrl("https://iyzipay.com.evil.example/?t=1"));
    assert.ok(!isIyzicoPageUrl("https://eviliyzipay.com/?t=1"));
    assert.ok(!isIyzicoPageUrl("not a url"));
    assert.ok(!isIyzicoPageUrl(undefined));
  });
});
