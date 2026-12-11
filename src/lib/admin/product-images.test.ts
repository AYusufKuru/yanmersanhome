import assert from "node:assert/strict";
import { test } from "node:test";
import { planImages } from "@/lib/admin/product-images";

const own = new Set(["a", "b"]);

test("image order follows the list, mixing kept and new images", () => {
  const result = planImages(
    JSON.stringify([
      { ref: "url:/uploads/new.jpg", alt: "Kapak" },
      { ref: "id:b", alt: "" },
      { ref: "id:a", alt: " Yan " },
    ]),
    own,
  );
  assert.deepEqual(result, {
    plan: {
      add: [{ url: "/uploads/new.jpg", alt: "Kapak", sortOrder: 0 }],
      keep: [
        { id: "b", alt: "", sortOrder: 1 },
        { id: "a", alt: "Yan", sortOrder: 2 },
      ],
    },
  });
});

test("images of another product and outside paths are refused", () => {
  assert.ok("error" in planImages('[{"ref":"id:zzz","alt":""}]', own));
  assert.ok(
    "error" in planImages('[{"ref":"url:https://x.test/a.jpg","alt":""}]', own),
  );
  assert.ok(
    "error" in planImages('[{"ref":"url:/uploads/../x.jpg","alt":""}]', own),
  );
  assert.ok(
    "error" in
      planImages('[{"ref":"id:a","alt":""},{"ref":"id:a","alt":""}]', own),
  );
  assert.ok("error" in planImages("not json", own));
});

test("at most eight images and an empty list is fine", () => {
  const nine = Array.from({ length: 9 }, (_, index) => ({
    ref: `url:/uploads/${index}.jpg`,
    alt: "",
  }));
  assert.deepEqual(planImages(JSON.stringify(nine), own), {
    error: "En fazla 8 görsel eklenebilir.",
  });
  assert.deepEqual(planImages("", own), { plan: { keep: [], add: [] } });
});
