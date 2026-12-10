import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { retrieveCheckoutForm } from "@/lib/payments/iyzico";
import { callbackIssued, siteUrl } from "@/lib/payments/iyzico-callback";
import { PaymentError, settleIyzico } from "@/lib/payments/settle";

const input = z.object({
  orderId: z.string().regex(/^[a-z0-9]{20,40}$/),
  signature: z.string().regex(/^[a-f0-9]{64}$/),
  token: z.string().regex(/^[A-Za-z0-9-]{10,200}$/),
});

function back(path: string) {
  // 303: the browser follows iyzico's POST with a GET.
  return NextResponse.redirect(new URL(path, siteUrl()), 303);
}

/**
 * iyzico posts the Checkout Form token here after the card step. The token
 * alone proves nothing: the result is fetched from iyzico, its signature
 * checked and matched to the order before anything is marked paid.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const query = new URL(request.url).searchParams;
  const parsed = input.safeParse({
    orderId: query.get("o"),
    signature: query.get("s"),
    token: form?.get("token"),
  });
  // `s` is issued with the payment form, so only that buyer gets this far.
  if (
    !parsed.success ||
    !callbackIssued(parsed.data.orderId, parsed.data.signature)
  ) {
    return back("/");
  }
  const { orderId, token } = parsed.data;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { lookupToken: true },
  });
  if (!order) {
    return back("/");
  }
  const orderPage = `/siparis/${order.lookupToken}/odeme`;

  try {
    const result = await retrieveCheckoutForm(token, orderId);
    if (result.ok) {
      await settleIyzico(result);
    } else {
      console.error("iyzico sonucu reddedildi.", result.reason);
    }
  } catch (error) {
    if (error instanceof PaymentError) {
      console.error("iyzico ödemesi işlenemedi.", error.message);
    } else {
      console.error(
        "iyzico sonucu işlenemedi.",
        error instanceof Error ? error.name : typeof error,
      );
    }
  }
  // The order page shows what was actually recorded.
  return back(orderPage);
}
