import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shipmentSchema } from "./admin/order-schema";
import { checkoutIssue, checkoutSchema } from "./checkout-schema";

const guest = {
  fullName: "Ayşe Deneme",
  phone: "0555 123 45 67",
  email: "Misafir@Yanmersanhome.local",
  city: "İzmir",
  district: "Karşıyaka",
  addressLine: "Deneme sokak no 4",
  postalCode: "35550",
  note: "",
  invoiceType: "INDIVIDUAL",
  companyName: "",
  taxNumber: "",
  taxOffice: "",
  acceptTerms: "on",
};

describe("sipariş formu", () => {
  it("misafir adresini kabul eder ve telefonu sadeleştirir", () => {
    const parsed = checkoutSchema.parse(guest);
    assert.equal(parsed.phone, "05551234567");
    assert.equal(parsed.email, "misafir@yanmersanhome.local");
  });

  it("kurumsal faturada vergi numarasını ister", () => {
    const parsed = checkoutSchema.safeParse({
      ...guest,
      invoiceType: "COMPANY",
      companyName: "A",
      taxNumber: "123",
      taxOffice: "",
    });
    assert.equal(parsed.success, false);
    if (!parsed.success) {
      assert.match(checkoutIssue(parsed.error), /ünvan|Vergi|vergi/i);
    }
  });

  it("sözleşme onayı olmadan siparişi reddeder", () => {
    for (const acceptTerms of [undefined, null, "", "off"]) {
      const parsed = checkoutSchema.safeParse({ ...guest, acceptTerms });
      assert.equal(parsed.success, false);
      if (!parsed.success) {
        assert.match(
          checkoutIssue(parsed.error),
          /ön bilgilendirme formunu ve mesafeli satış sözleşmesini onaylayın/,
        );
      }
    }
  });

  it("fatura adresi teslimat adresiyle aynıysa ayrı adres istemez", () => {
    const parsed = checkoutSchema.safeParse({ ...guest });
    assert.equal(parsed.success, true);
  });

  it("ayrı fatura adresinde eksik alanları işaretler", () => {
    const parsed = checkoutSchema.safeParse({
      ...guest,
      billingSeparate: "on",
      billingName: "Ayşe Deneme",
      billingCity: "",
      billingDistrict: "Bornova",
      billingAddressLine: "Fatura sokak no 9",
      billingPostalCode: "35a",
    });
    assert.equal(parsed.success, false);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => issue.path[0]);
      assert.deepEqual(fields.sort(), ["billingCity", "billingPostalCode"]);
    }
  });

  it("ayrı fatura adresini kabul eder", () => {
    const parsed = checkoutSchema.parse({
      ...guest,
      billingSeparate: "on",
      billingName: "Deneme Ltd.",
      billingCity: "İzmir",
      billingDistrict: "Bornova",
      billingAddressLine: "Fatura sokak no 9",
      billingPostalCode: "",
    });
    assert.equal(parsed.billingCity, "İzmir");
  });

  it("kısa takip numarasını reddeder", () => {
    const parsed = shipmentSchema.safeParse({
      id: "order_1",
      carrier: "Yurtiçi Kargo",
      trackingNumber: "12",
    });
    assert.equal(parsed.success, false);
  });
});
