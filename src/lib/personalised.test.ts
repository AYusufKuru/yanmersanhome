import assert from "node:assert/strict";
import { test } from "node:test";
import { isPersonalised } from "./personalised";

test("personalised products are recognised by name or slug", () => {
  assert.equal(
    isPersonalised("Kişiye Özel Gold Porselen Söz Nişan Tepsi Seti"),
    true,
  );
  assert.equal(isPersonalised("KİŞİYE ÖZEL Manyetik Bıçak Standı"), true);
  assert.equal(isPersonalised("Bıçak standı", "kisiye-ozel-manyetik"), true);
});

test("ordinary products are not personalised", () => {
  assert.equal(isPersonalised("Doğrama Tahtası", "dograma-tahtasi"), false);
  assert.equal(isPersonalised("Özel seri sunum tepsisi"), false);
});
