"use server";

import { unstable_rethrow } from "next/navigation";
import { getCustomer, rememberAddress } from "@/lib/account";
import { checkoutSchema } from "@/lib/checkout-schema";
import { type FieldErrors, fieldIssues } from "@/lib/field-errors";
import { prisma } from "@/lib/db";
import { placeOrder } from "@/lib/order";
import { openIyzicoCheckout } from "@/lib/payments/open-iyzico";
import {
  activeProvider,
  liveChargeClosed,
  localPreview,
} from "@/lib/payments/providers";
import { settleLocalPreview } from "@/lib/payments/settle";

// `redirectTo` is opened with a full page load by the form: it is either
// iyzico's hosted payment page or an order page carrying a secret token, which
// must not be reached by client-side navigation (loaded analytics would record
// the URL).
export type CheckoutState = {
  error?: string;
  /** Per-field messages ("Boş bırakılamaz." / "Hatalı değer girdiniz."). */
  fieldErrors?: FieldErrors;
  redirectTo?: string;
  /** Submitted fields, echoed on error so the form reset keeps what was typed. */
  values?: Partial<Record<(typeof echoedFields)[number], string>>;
};

const echoedFields = [
  "addressPick",
  "fullName",
  "phone",
  "email",
  "city",
  "district",
  "addressLine",
  "postalCode",
  "note",
  "giftNote",
  "billingSeparate",
  "billingName",
  "billingCity",
  "billingDistrict",
  "billingAddressLine",
  "billingPostalCode",
  "invoiceType",
  "companyName",
  "taxNumber",
  "taxOffice",
  "saveAddress",
  "acceptTerms",
] as const;

function failed(
  error: string | undefined,
  formData: FormData,
  fieldErrors?: FieldErrors,
): CheckoutState {
  const values: CheckoutState["values"] = {};
  for (const field of echoedFields) {
    const value = formData.get(field);
    if (typeof value === "string") {
      values[field] = value.slice(0, 2000);
    }
  }
  return { error, fieldErrors, values };
}

export async function submitOrder(
  _state: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    city: formData.get("city"),
    district: formData.get("district"),
    addressLine: formData.get("addressLine"),
    postalCode: formData.get("postalCode"),
    note: formData.get("note"),
    giftNote: formData.get("giftNote") ?? "",
    billingSeparate: formData.get("billingSeparate") ?? undefined,
    // Absent while billing is the delivery address.
    billingName: formData.get("billingName") ?? "",
    billingCity: formData.get("billingCity") ?? "",
    billingDistrict: formData.get("billingDistrict") ?? "",
    billingAddressLine: formData.get("billingAddressLine") ?? "",
    billingPostalCode: formData.get("billingPostalCode") ?? "",
    invoiceType: formData.get("invoiceType"),
    companyName: formData.get("companyName"),
    taxNumber: formData.get("taxNumber"),
    taxOffice: formData.get("taxOffice"),
    acceptTerms: formData.get("acceptTerms"),
  });
  if (!parsed.success) {
    const issues = fieldIssues(parsed.error, formData, [
      "acceptTerms",
      "invoiceType",
      "billingSeparate",
    ]);
    return failed(issues.error, formData, issues.fieldErrors);
  }

  // A live provider that cannot charge yet would leave an order nobody can pay.
  if (liveChargeClosed()) {
    return failed(
      "Online ödeme şu an kapalı olduğu için sipariş alınamıyor. Lütfen daha sonra yeniden deneyin.",
      formData,
    );
  }

  let customer: Awaited<ReturnType<typeof getCustomer>>;
  let result: Awaited<ReturnType<typeof placeOrder>>;
  try {
    customer = await getCustomer();
    const details = customer
      ? { ...parsed.data, email: customer.email }
      : parsed.data;
    result = await placeOrder(details, customer?.id ?? null);
  } catch (error) {
    unstable_rethrow(error);
    // Only the error class and code: messages can echo personal details.
    const code =
      typeof error === "object" && error && "code" in error
        ? String(error.code)
        : "";
    console.error(
      "Sipariş kaydı tamamlanamadı.",
      error instanceof Error ? error.name : typeof error,
      code,
    );
    return failed(
      "Sipariş şu an kaydedilemedi. Biraz sonra yeniden deneyin.",
      formData,
    );
  }
  if ("error" in result) {
    return failed(
      result.error ?? "Sipariş kaydedilemedi. Yeniden deneyin.",
      formData,
    );
  }
  const details = parsed.data;

  if (customer && formData.get("saveAddress") === "on") {
    try {
      await rememberAddress(customer.id, {
        fullName: details.fullName,
        phone: details.phone,
        city: details.city,
        district: details.district,
        line: details.addressLine,
        postalCode: details.postalCode,
      });
    } catch {
      // Sipariş kaydı oluştu; adres ayrıca kaydedilemedi.
    }
  }

  // Straight to payment: iyzico's hosted page, or the test payment screen.
  // If iyzico cannot be opened the order is saved but unpaid; its payment page
  // explains that and offers a retry.
  const paymentPage = `/siparis/${result.token}/odeme`;
  // Local preview: the card step is skipped and the buyer lands on the same
  // result page iyzico's callback would send them to.
  if (localPreview()) {
    try {
      const placed = await prisma.order.findUnique({
        where: { lookupToken: result.token },
        select: { id: true },
      });
      if (placed) {
        await settleLocalPreview(placed.id);
      }
    } catch (error) {
      unstable_rethrow(error);
      console.error(
        "Yerel test ödemesi kaydedilemedi.",
        error instanceof Error ? error.message : typeof error,
      );
    }
    return { redirectTo: paymentPage };
  }
  if (activeProvider() !== "iyzico") {
    return { redirectTo: paymentPage };
  }
  try {
    const opened = await openIyzicoCheckout(result.token);
    return { redirectTo: "url" in opened ? opened.url : paymentPage };
  } catch (error) {
    unstable_rethrow(error);
    return { redirectTo: paymentPage };
  }
}
