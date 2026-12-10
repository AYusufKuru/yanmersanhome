import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addressSchema } from "./account-schema";
import { fieldInvalid, fieldIssues, fieldMissing } from "./field-errors";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

describe("fieldIssues", () => {
  it("marks empty fields as missing and bad values as invalid", () => {
    const values = {
      fullName: "  ",
      phone: "123",
      city: "İstanbul",
      district: "Kadıköy",
      line: "Deneme Sk. 1",
      postalCode: "",
    };
    const parsed = addressSchema.safeParse(values);
    assert.equal(parsed.success, false);
    const result = fieldIssues(parsed.error!, form(values));
    assert.deepEqual(result, {
      fieldErrors: { fullName: fieldMissing, phone: fieldInvalid },
    });
  });

  it("reports issues on non-field inputs as a general error", () => {
    const values = {
      fullName: "Test Alıcı",
      phone: "05321234567",
      city: "İstanbul",
      district: "Kadıköy",
      line: "kısa",
      postalCode: "",
    };
    const parsed = addressSchema.safeParse(values);
    const result = fieldIssues(parsed.error!, form(values), ["line"]);
    assert.deepEqual(result, { error: "Açık adres en az 5 karakter olmalı." });
  });
});
