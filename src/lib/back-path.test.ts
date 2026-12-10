import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parentPath } from "./back-path";

describe("parentPath", () => {
  it("goes one level up", () => {
    assert.equal(parentPath("/hesap/sifre"), "/hesap");
    assert.equal(parentPath("/siparis/abc/odeme"), "/siparis/abc");
    assert.equal(parentPath("/admin/urunler/123"), "/admin/urunler");
  });

  it("goes home from top-level pages and prefixes without a page", () => {
    assert.equal(parentPath("/"), "/");
    assert.equal(parentPath("/sepet"), "/");
    assert.equal(parentPath("/kategori/mermer"), "/");
    assert.equal(parentPath("/siparis/abc"), "/");
    assert.equal(parentPath("/stok-bildirimi/abc"), "/");
  });
});
