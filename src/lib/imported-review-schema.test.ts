import assert from "node:assert/strict";
import { test } from "node:test";
import { importedReviewSchema } from "@/lib/feedback-schema";

const base = {
  productId: "p1",
  authorName: "Ayşe K.",
  source: "",
  rating: "5",
  body: "Çok güzel paketlenmişti.",
  date: "",
};

test("imported review: empty platform and date become null", () => {
  const parsed = importedReviewSchema.parse(base);
  assert.equal(parsed.source, null);
  assert.equal(parsed.date, null);
  assert.equal(parsed.rating, 5);
});

test("imported review keeps platform and a past date", () => {
  const parsed = importedReviewSchema.parse({
    ...base,
    source: " Trendyol ",
    date: "2026-03-14",
  });
  assert.equal(parsed.source, "Trendyol");
  assert.equal(parsed.date?.getFullYear(), 2026);
});

test("imported review rejects bad input", () => {
  const future = new Date(Date.now() + 3 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  for (const patch of [
    { authorName: "A" },
    { rating: "6" },
    { body: "" },
    { productId: "" },
    { date: "14.03.2026" },
    { date: future },
  ]) {
    const result = importedReviewSchema.safeParse({ ...base, ...patch });
    assert.equal(result.success, false, JSON.stringify(patch));
  }
});

test("review photo addresses: only Trendyol CDN, normalised to 1200px", async () => {
  const { reviewPhotoUrl } = await import("@/lib/feedback-schema");
  assert.equal(
    reviewPhotoUrl(
      "https://cdn.dsmcdn.com/mnresize/300/300/prod-product-review-media_1/img/1/2/a-1.jpeg",
    ),
    "https://cdn.dsmcdn.com/mnresize/1200/1200/prod-product-review-media_1/img/1/2/a-1.jpeg",
  );
  for (const bad of [
    "http://cdn.dsmcdn.com/a.jpeg",
    "https://evil.example/a.jpeg",
    "https://cdn.dsmcdn.com.evil.example/a.jpeg",
    "https://user@cdn.dsmcdn.com/a.jpeg",
    "https://cdn.dsmcdn.com:8443/a.jpeg",
    "https://cdn.dsmcdn.com/a.svg",
    "not a url",
  ]) {
    assert.equal(reviewPhotoUrl(bad), null, bad);
  }
});
