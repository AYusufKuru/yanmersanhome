import assert from "node:assert/strict";
import { test } from "node:test";
import {
  capitalizeFirst,
  formatPersonName,
  formatSize,
  publicName,
} from "./format";

test("capitalizeFirst raises only the first letter, Turkish-aware", () => {
  assert.equal(capitalizeFirst("  iğde sok. no 5 "), "İğde sok. no 5");
  assert.equal(capitalizeFirst("ABC Plaza"), "ABC Plaza");
  assert.equal(capitalizeFirst(""), "");
});

test("formatPersonName capitalises every word, Turkish-aware", () => {
  assert.equal(formatPersonName("ayşe nur İNCE"), "Ayşe Nur İnce");
  assert.equal(formatPersonName("iş yeri"), "İş Yeri");
});

test("public name keeps the first name and the last initial", () => {
  assert.equal(publicName("deneme müşteri"), "Deneme M.");
  assert.equal(publicName("Ayşe Nur İnce"), "Ayşe İ.");
  assert.equal(publicName("  Ali "), "Ali");
});

test("description builder keeps every letter and joins short parts", async () => {
  const { buildDescription } = await import("./seo");
  const text = buildDescription(["Beyaz  sehpa", "Test için eklenen sehpa."]);
  assert.equal(text, "Beyaz sehpa. Test için eklenen sehpa.");
});

test("formatSize adds the unit to plain sizes", () => {
  assert.equal(formatSize("120 x 60"), "120 × 60 cm");
  assert.equal(formatSize("40×40 cm"), "40 × 40 cm");
  assert.equal(formatSize("Büyük"), "Büyük");
});
