import {
  applyOffers,
  type AppliedOffer,
  type OfferRule,
} from "@/lib/offer-rules";

export type QuoteLine = {
  unitKurus: number;
  quantity: number;
  stock: number;
  active: boolean;
  /** Needed to match campaigns; lines without it get no campaign. */
  productId?: string;
  categoryId?: string;
};

export type QuoteCoupon = {
  type: "PERCENT" | "FIXED";
  /** Yüzde için 10 = %10. Sabit tutar kuruş cinsindendir. */
  amount: number;
  minSubtotalKurus: number | null;
  active: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
  usageCount: number;
  usageLimit: number | null;
  perUserCount: number | null;
  perUserLimit: number | null;
};

export type QuoteInput = {
  lines: QuoteLine[];
  coupon: QuoteCoupon | null;
  /** Active campaigns (lib/offer-rules.ts). */
  offers?: OfferRule[];
  shippingFeeKurus: number;
  freeShippingLimitKurus: number | null;
  now: Date;
};

export type PricedLine = {
  index: number;
  quantity: number;
  lineKurus: number;
  offerDiscountKurus: number;
  available: boolean;
};

export type QuoteResult = {
  lines: PricedLine[];
  subtotalKurus: number;
  offerDiscountKurus: number;
  /** Campaigns that discounted this cart, biggest saving first. */
  appliedOffers: AppliedOffer[];
  couponDiscountKurus: number;
  discountKurus: number;
  shippingKurus: number;
  totalKurus: number;
  couponMessage: string | null;
};

function clampQuantity(line: QuoteLine) {
  if (!line.active || line.stock <= 0 || line.unitKurus < 0) {
    return 0;
  }
  return Math.min(Math.max(line.quantity, 0), line.stock);
}

function couponMessage(coupon: QuoteCoupon, subtotalKurus: number, now: Date) {
  if (!coupon.active) {
    return "Bu kupon geçerli değil.";
  }
  if (coupon.startsAt && coupon.startsAt > now) {
    return "Bu kupon henüz başlamadı.";
  }
  if (coupon.endsAt && coupon.endsAt < now) {
    return "Bu kuponun süresi doldu.";
  }
  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    return "Bu kuponun kullanım hakkı doldu.";
  }
  if (
    coupon.perUserLimit !== null &&
    coupon.perUserCount !== null &&
    coupon.perUserCount >= coupon.perUserLimit
  ) {
    return "Bu kuponu daha önce kullandınız.";
  }
  if (
    coupon.minSubtotalKurus !== null &&
    subtotalKurus < coupon.minSubtotalKurus
  ) {
    return "Bu kupon için sepet tutarı yetersiz.";
  }
  if (
    coupon.type === "PERCENT" &&
    (coupon.amount <= 0 || coupon.amount > 100)
  ) {
    return "Bu kupon geçerli değil.";
  }
  if (coupon.type === "FIXED" && coupon.amount <= 0) {
    return "Bu kupon geçerli değil.";
  }
  return null;
}

export function quoteCart(input: QuoteInput): QuoteResult {
  const quantities = input.lines.map(clampQuantity);
  const offers = applyOffers(
    input.lines.map((line, index) => ({
      productId: line.productId ?? "",
      categoryId: line.categoryId ?? "",
      unitKurus: line.unitKurus,
      quantity: line.productId ? quantities[index] : 0,
    })),
    input.offers ?? [],
    input.now,
  );
  const lines = input.lines.map((line, index) => {
    const quantity = quantities[index];
    const lineKurus = quantity * line.unitKurus;
    return {
      index,
      quantity,
      lineKurus,
      offerDiscountKurus: Math.min(offers.lineDiscounts[index] ?? 0, lineKurus),
      available: quantity > 0,
    };
  });
  const subtotalKurus = lines.reduce(
    (sum, line) => sum + (line.available ? line.lineKurus : 0),
    0,
  );
  const offerDiscountKurus = Math.min(
    subtotalKurus,
    lines.reduce(
      (sum, line) => sum + (line.available ? line.offerDiscountKurus : 0),
      0,
    ),
  );
  const afterOffer = subtotalKurus - offerDiscountKurus;
  // Items in campaigns that exclude coupons are not discounted again.
  const couponBase = Math.max(afterOffer - offers.couponExcludedKurus, 0);

  let couponDiscountKurus = 0;
  let message: string | null = null;
  if (input.coupon) {
    message =
      couponBase === 0 && afterOffer > 0
        ? "Bu kupon kampanyalı ürünlerle birlikte kullanılamaz."
        : couponMessage(input.coupon, couponBase, input.now);
    if (!message && couponBase > 0) {
      if (input.coupon.type === "PERCENT") {
        couponDiscountKurus = Math.round(
          (couponBase * input.coupon.amount) / 100,
        );
      } else {
        couponDiscountKurus = Math.min(input.coupon.amount, couponBase);
      }
      couponDiscountKurus = Math.min(
        Math.max(couponDiscountKurus, 0),
        couponBase,
      );
    }
  }

  const discountKurus = Math.min(
    subtotalKurus,
    offerDiscountKurus + couponDiscountKurus,
  );
  const afterDiscount = subtotalKurus - discountKurus;
  const free =
    input.freeShippingLimitKurus !== null &&
    afterDiscount >= input.freeShippingLimitKurus;
  const shippingKurus =
    subtotalKurus === 0 || free ? 0 : Math.max(input.shippingFeeKurus, 0);
  const totalKurus = afterDiscount + shippingKurus;

  return {
    lines,
    subtotalKurus,
    offerDiscountKurus,
    appliedOffers: offers.applied,
    couponDiscountKurus,
    discountKurus,
    shippingKurus,
    totalKurus,
    couponMessage: message,
  };
}

export function lira(kurus: number) {
  return kurus / 100;
}
