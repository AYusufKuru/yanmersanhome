import assert from "node:assert/strict";
import test from "node:test";
import { variantLinksSchema } from "@/lib/admin/schema";
import { planVariantGroup } from "@/lib/admin/variant-group";

const newId = () => "new";

test("linking two ungrouped products starts a new group", () => {
  assert.deepEqual(
    planVariantGroup({
      selfId: "a",
      selfGroup: null,
      linked: [{ id: "b", group: null }],
      newId,
    }),
    { group: "new", members: ["a", "b"] },
  );
});

test("the product's own group is kept", () => {
  assert.deepEqual(
    planVariantGroup({
      selfId: "a",
      selfGroup: "g1",
      linked: [
        { id: "b", group: "g1" },
        { id: "c", group: null },
      ],
      newId,
    }),
    { group: "g1", members: ["a", "b", "c"] },
  );
});

test("an ungrouped product joins the group of a product it links", () => {
  assert.deepEqual(
    planVariantGroup({
      selfId: "c",
      selfGroup: null,
      linked: [
        { id: "a", group: null },
        { id: "b", group: "g1" },
      ],
      newId,
    }),
    { group: "g1", members: ["c", "a", "b"] },
  );
});

test("no links means leaving the group; self and duplicates are ignored", () => {
  assert.deepEqual(
    planVariantGroup({
      selfId: "a",
      selfGroup: "g1",
      linked: [{ id: "a", group: "g1" }],
      newId,
    }),
    { group: null, members: [] },
  );
  assert.deepEqual(
    planVariantGroup({
      selfId: "a",
      selfGroup: null,
      linked: [
        { id: "b", group: null },
        { id: "b", group: null },
      ],
      newId,
    }).members,
    ["a", "b"],
  );
});

test("variant panel input is validated", () => {
  assert.equal(
    variantLinksSchema.safeParse({ label: " Gold ", linked: ["x"] }).data
      ?.label,
    "Gold",
  );
  assert.equal(
    variantLinksSchema.safeParse({ label: "x".repeat(41), linked: [] }).success,
    false,
  );
  assert.equal(
    variantLinksSchema.safeParse({
      label: "",
      linked: Array.from({ length: 31 }, (_, i) => `p${i}`),
    }).success,
    false,
  );
});
