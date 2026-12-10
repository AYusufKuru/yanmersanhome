---
name: commerce-audit
description: Audit checklist for this store's money and order paths (cart, quote, coupons, checkout, payment callback, stock, orders, admin actions) and Turkish legal requirements. Use when auditing, reviewing or changing checkout, payments, pricing, coupons, orders, accounts or admin actions.
---

# Commerce audit (Yanmersanhome)

Diagnose first; change code only when asked. Report each finding as
`severity · file:line · problem · exploit/impact · fix`, then append a one-line entry to `docs/claude-knowledge.md`.

## How to work
1. Map entry points with Grep, not full reads: `"use server"`, `export async function POST|GET`, `formData.get`.
2. For each entry point trace: input → Zod schema → authz check → DB write → response.
3. Confirm with a test (`node:test`, `npm test`) or a reproducible request before calling something a bug.

## Checklist
**Pricing & cart** (`lib/cart.ts`, `lib/quote.ts`, `lib/size-price.ts`, `lib/offer.ts`)
- Totals, unit prices, area/size prices, discounts and shipping recomputed server-side from DB at order creation.
- Decimal math safe (no float drift); rounding consistent with TRY kuruş.
- Quantity bounds, negative/zero values, inactive/archived products and removed sizes rejected.

**Coupons** (`lib/admin/coupon-schema.ts`, `CouponUsage`)
- Expiry, min total, usage limits per coupon and per user enforced atomically (transaction / unique constraint), not check-then-write.
- Coupon cannot make total negative or stack unintentionally with offers.

**Orders & stock** (`lib/order.ts`, `lib/admin/order-flow.ts`)
- Stock decrement and order creation in one transaction; concurrent checkouts cannot oversell.
- Order status transitions only via the allowed flow; `OrderEvent` audit trail written.
- Guest order tokens (`siparis/[token]`) unguessable, no IDOR on `hesap/siparisler/[id]`.

**Payments** (`lib/payments/*`, `api/payments/callback`)
- Callback signature verified with constant-time compare before any state change.
- Amount and currency in callback match the stored order; settlement idempotent (replays don't double-settle).
- Mock provider can never run in production unnoticed; no fake "paid" state.

**Auth & admin** (`lib/auth.ts`, `app/admin/**/actions.ts`)
- Every admin action re-checks session + ADMIN role server-side (proxy.ts is not enough).
- Session cookies httpOnly, secure in prod, sameSite; rotation on login; logout destroys server session.
- Login lockout, password reset tokens single-use + expiring + hashed; no user enumeration.
- Uploads (`lib/admin/images.ts`, `uploads/[name]`): MIME/size checks, no path traversal, safe content-type.

**Privacy & legal (TR)**
- KVKK notice, cookie consent gating analytics (`analytics-scripts.tsx`), mesafeli satış + ön bilgilendirme at checkout, iade/iptal policy.
- No invented company identity; placeholders until real data exists.
- No PII or secrets in logs, errors, analytics events or URLs.
