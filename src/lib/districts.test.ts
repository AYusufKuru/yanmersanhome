import assert from "node:assert/strict";
import { test } from "node:test";
import { districts } from "./districts";
import { provinces } from "./provinces";

test("every province has its districts, 973 in total", () => {
  assert.deepEqual(Object.keys(districts).sort(), [...provinces].sort());
  const total = Object.values(districts).reduce(
    (sum, list) => sum + list.length,
    0,
  );
  assert.equal(total, 973);
  for (const [province, list] of Object.entries(districts)) {
    assert.ok(list.length > 0, province);
    assert.equal(new Set(list).size, list.length, `${province} has repeats`);
  }
});

test("district lists match known counts", () => {
  assert.equal(districts["İstanbul"].length, 39);
  assert.equal(districts.Ankara.length, 25);
  assert.equal(districts["İzmir"].length, 30);
  assert.equal(districts.Trabzon.length, 18);
  assert.ok(districts.Trabzon.includes("Ortahisar"));
  assert.ok(districts["Hakkâri"].includes("Derecik"));
  assert.ok(districts.Adana.includes("Çukurova"));
  // Non-metropolitan centres are listed as "Merkez".
  assert.ok(districts.Rize.includes("Merkez"));
});
