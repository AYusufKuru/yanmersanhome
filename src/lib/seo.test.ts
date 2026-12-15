import assert from "node:assert/strict";
import { test } from "node:test";
import { usefulAlt, withoutBrand } from "./seo";

test("placeholder alt texts are dropped in any Unicode form or case", () => {
  assert.equal(usefulAlt("Ürün görseli"), "");
  assert.equal(usefulAlt("Ürün görseli".normalize("NFD")), "");
  assert.equal(usefulAlt(" ÜRÜN GÖRSELİ. "), "");
  assert.equal(usefulAlt("Ürün görseli 2"), "");
  assert.equal(usefulAlt("​Görsel"), "");
  assert.equal(usefulAlt(""), "");
});

test("descriptive alt texts are kept", () => {
  assert.equal(
    usefulAlt("Beyaz gri damar desenli porselen taş kesme tahtası"),
    "Beyaz gri damar desenli porselen taş kesme tahtası",
  );
  assert.equal(usefulAlt("Ürün görseli ön yüz"), "Ürün görseli ön yüz");
});

test("typed brand suffix is removed from titles once", () => {
  assert.equal(
    withoutBrand("Büyük Boy Porselen Kesme Tahtası 35x20 cm | YanmersanHome"),
    "Büyük Boy Porselen Kesme Tahtası 35x20 cm",
  );
  assert.equal(withoutBrand("Sunum Tepsisi - Yanmersan Home"), "Sunum Tepsisi");
  assert.equal(withoutBrand("Yanmersanhome"), "Yanmersanhome");
});
