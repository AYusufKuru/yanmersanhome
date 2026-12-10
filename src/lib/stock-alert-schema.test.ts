import assert from "node:assert/strict";
import { test } from "node:test";
import { stockAlertSchema } from "./stock-alert-schema";

test("stock alert e-mail is trimmed and lower-cased", () => {
  const parsed = stockAlertSchema.parse({
    slug: "traverten-tepsi",
    email: "  Musteri@Ornek.com ",
  });
  assert.equal(parsed.email, "musteri@ornek.com");
});

test("stock alert rejects a bad e-mail or an empty product", () => {
  assert.equal(
    stockAlertSchema.safeParse({ slug: "x", email: "yok" }).success,
    false,
  );
  assert.equal(
    stockAlertSchema.safeParse({ slug: " ", email: "a@b.co" }).success,
    false,
  );
});
