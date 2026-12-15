import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clampSize,
  clampTextPosition,
  textSizeFromPoints,
  toPoints,
  fitTextBox,
  cleanText,
  initialDesign,
  nextTextItem,
  normalizeAngle,
  quoteDesign,
} from "./design";
import { demoProducts } from "./demo-product";

const product = demoProducts[0];

test("clampSize keeps whole cm inside the range", () => {
  assert.equal(clampSize(10, 30, 60), 30);
  assert.equal(clampSize(99, 30, 60), 60);
  assert.equal(clampSize(42.6, 30, 60), 43);
  assert.equal(clampSize(Number.NaN, 30, 60), 30);
});

test("cleanText limits lines and characters", () => {
  assert.equal(cleanText("a\nb\nc", 10, 2), "a\nb");
  assert.equal(cleanText("abcdef", 4, 1), "abcd");
  assert.equal(cleanText("abc\ndef", 4, 2), "abc\nd");
  assert.equal(cleanText("Ğİş\r\n", 10, 1), "Ğİş");
});

test("default design costs the base price", () => {
  const quote = quoteDesign(product, initialDesign(product));
  assert.equal(quote.total, product.basePrice);
  assert.equal(quote.extraTextCount, 0);
});

test("bigger size uses the area rate", () => {
  const design = { ...initialDesign(product), width: 50 };
  const added = (50 - 40) * 25 * product.areaIncrease;
  assert.equal(quoteDesign(product, design).total, product.basePrice + added);
});

test("out-of-range sizes are priced at the limit", () => {
  const design = { ...initialDesign(product), width: 500, depth: 25 };
  const atMax = { ...initialDesign(product), width: product.maxWidth };
  assert.equal(
    quoteDesign(product, design).total,
    quoteDesign(product, atMax).total,
  );
});

test("only texts after the first one cost extra, empty ones are free", () => {
  const base = initialDesign(product);
  const item = base.texts[0];
  const design = {
    ...base,
    texts: [
      item,
      { ...item, id: "b", text: "2026" },
      { ...item, id: "c", text: "  " },
    ],
  };
  const quote = quoteDesign(product, design);
  assert.equal(quote.extraTextCount, 1);
  assert.equal(quote.total, product.basePrice + product.extraTextPrice);
});

test("texts beyond the limit are not priced", () => {
  const base = initialDesign(product);
  const item = base.texts[0];
  const texts = Array.from({ length: product.maxTexts + 2 }, (_, i) => ({
    ...item,
    id: `t${i}`,
  }));
  const quote = quoteDesign(product, { ...base, texts });
  assert.equal(quote.extraTextCount, product.maxTexts - 1);
});

test("text position stays on the top face", () => {
  const size = { width: 40, depth: 25 };
  assert.deepEqual(clampTextPosition(100, -100, size), { x: 18.5, y: -11 });
  assert.deepEqual(clampTextPosition(3.14, 2.06, size), { x: 3.1, y: 2.1 });
  assert.deepEqual(clampTextPosition(Number.NaN, 1, size), { x: 0, y: 1 });
});

test("text size and angle are kept in range", () => {
  assert.equal(textSizeFromPoints(1, product), product.minTextSize);
  assert.equal(textSizeFromPoints(999, product), product.maxTextSize);
  // 72 pt is one inch.
  assert.ok(Math.abs(textSizeFromPoints(72, product) - 2.54) < 1e-9);
  assert.equal(toPoints(textSizeFromPoints(48.4, product)), 48);
  assert.equal(normalizeAngle(190), -170);
  assert.equal(normalizeAngle(-540), 180);
  assert.equal(normalizeAngle(-0.2), 0);
});

test("new texts get unique ids until the limit", () => {
  let design = initialDesign(product);
  for (let i = 1; i < product.maxTexts; i += 1) {
    const next = nextTextItem(product, design);
    assert.ok(next);
    assert.ok(!design.texts.some((t) => t.id === next.id));
    design = { ...design, texts: [...design.texts, next] };
  }
  assert.equal(nextTextItem(product, design), null);
});

test("a text box stays fully on the stone", () => {
  const stone = { width: 40, depth: 25 };
  const box = { halfWidth: 10, halfHeight: 2, rotation: 0 };
  assert.deepEqual(fitTextBox(100, 0, box, stone), { x: 9.5, y: 0, scale: 1 });
  const turned = fitTextBox(0, -100, { ...box, rotation: 90 }, stone);
  // Turned 90°, the 20 cm text runs front-to-back: 12 - 10 cm of room.
  assert.ok(Math.abs(turned.y + 2) < 1e-9);
  assert.equal(turned.scale, 1);
  const huge = fitTextBox(5, 5, { ...box, halfWidth: 39 }, stone);
  assert.equal(huge.x, 0);
  assert.equal(huge.scale, 19.5 / 39);
});
