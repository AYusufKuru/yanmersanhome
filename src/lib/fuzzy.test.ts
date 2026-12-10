import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { foldText, fuzzyMatches } from "./fuzzy";

describe("fuzzyMatches", () => {
  it("folds Turkish letters and case", () => {
    assert.equal(foldText("ÇİĞ Şişe Ölçü"), "cig sise olcu");
  });

  it("tolerates small typos", () => {
    assert.equal(fuzzyMatches("mermr", "Carrara mermer sehpa"), true);
    assert.equal(fuzzyMatches("cevz kasik", "Ceviz kaşık seti"), true);
    assert.equal(fuzzyMatches("trevertn", "Traverten mumluk"), true);
  });

  it("does not match unrelated words or short typos", () => {
    assert.equal(fuzzyMatches("keten", "Ceviz servis tahtası"), false);
    assert.equal(fuzzyMatches("abc", "abd tabak"), false);
  });
});
