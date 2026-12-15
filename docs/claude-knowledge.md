# Project knowledge (compact)

Durable facts, decisions and audit findings. One line each, newest first per section.
Format: `YYYY-MM-DD · area · finding → status/next step (file:line)`. Remove items once fixed and verified.

## Decisions

- 2026-12-07 · tooling · Claude Code env: skills + settings + format hook in `.claude/` (installed from `claude-setup/`), MCP in `.mcp.json` (chrome-devtools, next-devtools, context7). No app code changed.

## Known facts

- Payment provider defaults to `mock`; iyzico/PayTR return "live charge disabled" until keys + signature verification exist (`src/lib/payments/providers.ts`).
- `src/proxy.ts` is a cookie-presence redirect only; it is not authorization.
- `npm run build` runs `prisma migrate deploy` first.
- 11 migrations, latest `20261204210000_product_area_price`. 31 Prisma models/enums incl. Order, Payment, Coupon, Offer, Wishlist, SiteSetting, LoginAttempt.
- Existing tests: analytics, checkout-schema, order-view, password, quote, payments/payment, admin/order-flow.

## Open findings (audit)

- 2026-12-07 · legal · Identity facts (unvan, MERSİS, vergi, adres, KEP, telefon, marka, meslek odası + kurallar URL) are empty `SiteSetting` fields; pages show "İşletme bilgisi eklenecek". No admin UI for them yet. Yurt dışı aktarım (hosting/analytics) needs the owner to actually meet KVKK m.9 (standart sözleşme).
- 2026-12-07 · data · Before deploying the stock change: PENDING orders created under the old logic already hold stock (paying them takes it again; cancelling no longer restores). Needs a one-time data fix on real DBs.
- 2026-12-07 · ux · React 19 form reset clears all checkout fields after any server error (pre-existing) → echo values back if wanted.
- 2026-12-07 · unverified · Coupon `FOR UPDATE` blocking under real concurrency not observable on PGlite (single session); `PAYMENT_PROVIDER=iyzico` path not exercised at runtime; analytics guard not tested with real GA/Meta IDs.
- 2026-12-07 · schema · Pre-existing drift: DB has a default on `Review.updatedAt` that schema lacks.
- 2026-12-07 · seo · Home has 3 H1; legal pages use site-wide description and no canonical.

## Legal/iyzico pass (2026-12-07)

- Legal texts: one source `components/storefront/sales-terms.tsx` (ön bilgilendirme, mesafeli satış, teslimat-iade); identity from `lib/legal-identity.ts`. Payment wording via `paymentSentence()` (mock = test mode). Logos always shown (iyzico review). Pages reading settings need `export const instant = false` (cacheComponents).
- Removed false claims: "Ömür boyu garanti", "Garantili paketleme", unconditional "Doğrulanmış Alıcı" (reviews need no purchase), hard-coded "Ücretsiz kargo", 2-day defect deadline, "Stok bu kayıtla ayrıldı", test-mode buyer count. No order e-mails exist (only password reset).
- `migrate deploy` uses DIRECT_URL first (prisma.config.ts) → always set DATABASE_URL and DIRECT_URL inline for local runs.

## Performance + SEO pass (2026-12-07)

- Request dedupe via React `cache`: getCustomer, getCartView, listRootCategories, getStoreCategory, getActiveProduct, getSellerProfile, siteSettings, current wishlist. Mutations keep uncached reads. Measured Prisma ops per request (dev, cart+wishlist session): / 20→10, product 26→14, kategori 22→10, sepet/odeme 16→5, legal 13→5.
- Measure with a temporary `console.log` in db.ts `$allOperations` + scratchpad qcount.cjs; remove afterwards.
- SEO: `lib/seo.ts` pageMetadata() gives title, description, canonical, full OG (shallow merge!) and Twitter. Home has one sr-only H1; slides/rails are h2, cards h3.
- React 19 form reset: uncontrolled inputs restore from defaultValue (echo values in action state), but <select> falls to first option → re-sync in onReset. Never send echoed state back as the action's first arg: next dev logs action args.
- Custom size ≠ standard size → `madeToOrder` (size-price.ts isMadeToOrder): no cayma (m.15/1-ç).

## Fixed and verified (Phase 2, 2026-12-07)

- Checkout deadlock (tx passed to `offersForProducts`), provider from `activeProvider()`, checkout errors stay on form, security headers, stock taken only on PAID (`lib/order-stock.ts`), terms checkbox + `Order.termsAcceptedAt`, badges, analytics off on token routes + full page loads into them, coupon row lock. Runtime: order created; declined payment → stock unchanged; paid → stock −qty; checkbox blocks (browser + server).
- Token-route navigation must happen in the action callback (not a useEffect): `placeOrder` revalidates the layout, `/odeme` re-renders as "cart empty" and unmounts the form.

- 2026-12-07 · baseline · `npm run lint`: 7 errors `react-hooks/set-state-in-effect` (account-tabs:31, cart-drawer:26/44/95, guest-gate:30, header:62, mobile-menu:18) + 2 unused-var warnings (cart.ts:313, catalog.ts:144) → intentionally unfixed, audit input.
- 2026-12-07 · baseline · `format:check`: 33 app files unformatted (src/app 13, src/components 15, src/lib 4, prisma/demo-products.ts) → intentionally unformatted, audit input. Tests 28/28, tsc clean.

## Tooling notes

- `npx prisma dev` = PGlite: serves only `template1` whatever DB name is requested; `CREATE DATABASE` is a no-op catalog entry. Verify with `SELECT current_database()`. Local runtime audit used instance on :51217 (template1) via inline `DATABASE_URL`; `.env` still points to :51214.
- chrome-devtools `fill("")` does not fire React `onChange` on controlled inputs; clear with real keystrokes.

- Glob is not gitignore-aware (returns `node_modules/**`); Grep is. Rule added to CLAUDE.md.
- Permission globs here: matching is case-insensitive (`A-Z` also matches `e`), `[!x]`/`[^x]` negation is NOT supported (treated literally), ranges work, `./name` without a slash matches at any depth. `.env.*` deny is built from per-character ranges so `.env.example` stays readable.
- Not covered by deny rules: Bash reads (`cat .env`), and the odd names `.env.e` … `.env.exampl`.
- 2026-12-07 · launch · iyzico/PayTR adapters are stubs: with a live provider checkout now refuses orders (no unpayable PENDING), mock settlement blocked server-side, test wording hidden. Real sales need the iyzico checkout-form + callback integration. No order e-mails; SiteSetting has no admin UI (DB only).
- 2026-12-07 · deploy · Prod (Vercel yanmersanhome, Neon neon-cerise-blanket): migrations 0712 applied, 0 orders/coupons/demo products, no SiteSetting row. Set NEXT_PUBLIC_SITE_URL=https://yanmersanhome.com, PAYMENT_PROVIDER=iyzico (sensitive). Deployed working tree via `vercel --prod` with .vercelignore (keeps .env*, .claude, claude-setup out). Personalised goods ("Kişiye özel" name) have no withdrawal: `lib/personalised.ts`.

## 2026-12-08 storefront suggestions

- Migration `20261208120000_stock_alert_gift_note` (StockAlert table, Order.giftNote) applied to local :51217 only; production still needs `prisma migrate deploy`.
- Stock alerts mail from `notifyStockAlerts` when admin raises stock from 0; needs SMTP, rows deleted after a successful send.
- After a Prisma schema change, restart `next dev` (it keeps the old client). TaskStop on `npm run dev` can orphan the `cmd /c next dev` tree on Windows; kill it by PID tree.

## 2026-12-08 review fixes

- Migration `20261208150000_rate_limit_login_ip_alert_optin` (applied to local :51217 only): `LoginAttempt.ip`, `RateLimitHit`, `StockAlert.confirmToken/confirmedAt` (old rows backfilled as confirmed).
- Rate limits: `src/lib/rate-limit.ts` (DB-backed, per IP via x-forwarded-for). Login lock is per e-mail+IP, plus 30 failures per IP across e-mails.
- `activeProvider()` falls back to "iyzico" (closed, no keys) in production when PAYMENT_PROVIDER is unset; set `PAYMENT_PROVIDER=mock` explicitly for a test deployment.
- Stock alerts are double opt-in (`/stok-bildirimi/[token]`, button confirm); unconfirmed rows purged after 7 days (KVKK text says so).
- Reviews only from buyers with a PAID/PREPARING/SHIPPED/DELIVERED order (`src/lib/purchase.ts`); admin moderation at `/admin/yorumlar`. Public names are "Ad S." (`publicName`).
- Order mails via `after()` in `src/lib/order-mail.ts`: placed (buyer + store), paid (buyer + store), shipped (buyer).
- Image optimisation stays off (Vercel quota, commit 47302d6); storefront JPEGs were recompressed in place with sharp/mozjpeg q80 (18.8 MB → 6.4 MB).
- CSP keeps 'unsafe-inline' for scripts (Next inline bootstrap); a nonce-based CSP would force every page dynamic. Add the iyzico host to form-action/frame-src when it goes live.

## 2026-12-08 checkout flow

- Cart button "Devam et" → `/odeme` (form + summary, one opaque `legal-panel`) → "Siparişi tamamla" places the order and goes straight to iyzico (`lib/payments/open-iyzico.ts`, shared with the retry button). Mock mode lands on `/siparis/[token]/odeme`; iyzico start failure falls back there too. The receipt page `/siparis/[token]` is no longer in the flow (still used by mails/account). iyzico path not exercised at runtime (no keys).
- Storefront pages sit on a photo background: every page's content must be inside a `surface-panel rounded-3xl border border-line` card (bare text is unreadable). Product page is exempt (plain background via `product-surface.tsx`).
- Form errors: `components/storefront/use-field-errors.tsx` (client: native constraints on submit, messages above inputs, red via `aria-invalid`) + `lib/field-errors.ts` `fieldIssues()` (server: Zod → "Boş bırakılamaz." / "Hatalı değer girdiniz."; hidden/checkbox issues stay a general message). Used by checkout, account, stock-alert, review/question/answer forms. Admin forms not converted.
- Checkout "Siparişi tamamla" is disabled until terms are ticked; `onReset` restores the checkbox + invoice radios after React's post-action form reset.
- Back button on every page: `SiteBackButton` (store layout + root 404, direct child of `.store-surface`, z-index 41 above the header gradient at the top, 1 once scrolled; floats over the home hero). Product page keeps its own (category fallback). Admin: `AdminBackButton` in the panel layout + admin login. Fallback path: `lib/back-path.ts`.
- Migration `20261208180000_order_billing_address` (Order.billingName/City/District/AddressLine/PostalCode, all null = same as delivery) applied to local :51214 (`yanmersanhome` instance) only. NOT applied to :51217 or Neon/production. Checkout sends `billingSeparate=on` only when the buyer unticks "aynı"; iyzico billingAddress uses it.

## Old price / discount (2026-12-08)
- `compareAtPrice` is no longer typed in admin or shown. The storefront old price = lowest price of the 30 days before the current price, from `ProductPrice` history (`src/lib/price-history.ts`, used in `catalog.ts`). Admin create/update records a row when the price changes. No discount on custom sizes.
- Migration `20261208200000_product_price_history` applied to local 51214 only; production needs it before deploy (backfills one row per product, so no discounts show until a real price drop).
- Contact details (address, phone, Instagram) live in `src/lib/seller.ts` and are the fallback for site settings in contracts and footer. ETBİS/MERSİS/tax no. are not in the repo — never invent them.
- Lint: 7 `react-hooks/set-state-in-effect` errors exist at HEAD in header/cart-drawer/mobile-menu/guest-gate/account-tabs (mount flags); not from this work.

## Domains / DNS (2026-12-10)
- Primary domain is `https://yanmersanhome.com` (apex). `www.yanmersanhome.com` is on the Vercel project only as a 301 redirect to the apex (own Let's Encrypt cert). Before this it was missing from Vercel → SSL name-mismatch error on www.
- DNS is at Hostinger (NS `*.dns-parking.com`): apex A 216.198.79.1 (Vercel), www CNAME → apex, MX mx1/mx2.hostinger.com, SPF + DMARC TXT. Leave mail records alone.
- `NEXT_PUBLIC_SITE_URL` in Vercel resolves to the apex (canonical/og:url/sitemap confirm). iyzico callback URL is built from it (`src/lib/payments/iyzico-callback.ts`), so it never uses www. A 301 turns POST into GET, so a www callback would lose the token — keep callbacks on the apex.
- Migration `20261211120000_address_label` (`Address.label`, optional customer-given name like "Ev"/"İş"; shown in /hesap list and checkout address picker) applied to local 51214 only; production needs `prisma migrate deploy`.
- After `prisma generate`, restart `next dev`: the running server keeps the old client and fails with "Unknown argument" errors.
- `src/lib/districts.ts`: 81 il / 973 ilçe from TürkiyeAPI (api.turkiyeapi.dev), checked against tr.wikipedia "Türkiye'nin ilçeleri" (2026-12-11): only spelling differs (Merkez vs il adı, â). Non-metropolitan centres are "Merkez". City/district pickers in `components/storefront/city-select.tsx`; server still accepts free text.
- Local preview (`localPreview()` in `lib/payments/providers.ts`: PAYMENT_PROVIDER=mock and NODE_ENV!=production): buyer pages use live/iyzico wording, checkout skips iyzico and settles a mock payment, then redirects to `/siparis/[token]/odeme` like the iyzico callback. Admin still shows "Test ödemesi". Production builds can never auto-settle.
- Mails: account (welcome, password reset link, password changed) and question mails in `lib/notify-mail.ts`; order mails (placed, paid, shipped, delivered, cancelled, refunded + store copy for placed/paid) in `lib/order-mail.ts`; stock alerts in `lib/stock-alert.ts`. All skip silently when SMTP env is unset. Local test: run a fake SMTP sink and start `next dev` with SMTP_HOST=127.0.0.1 SMTP_PORT=2525 (process env beats .env).
- Orders: placing an order no longer empties the cart or sends a mail. On successful payment `emptyOrderCart` (settle.ts) removes the paid lines from the cart (Order.cartId, migration 20261211160000_order_cart_id, applied locally only) and the single "siparişiniz alındı" mail goes out. A new checkout from the same cart cancels earlier unpaid attempts (frees their coupon). The account list hides unpaid/abandoned orders; failed card payment shows PaymentFailed with retry.
- Shipping: fee, free-shipping limit and min order are edited at /admin/ayarlar (SiteSetting row "default"). Migration 20261211180000_default_shipping fills 70 TL / 800 TL only when settings were never set (applied locally only).
- Admin orders: contact/address/invoice/notes editable (updateOrderDetails, reuses checkoutSchema, logs an OrderEvent). Items and amounts are not editable. Delete only when deleteBlocker (lib/admin/order-flow.ts) allows: never paid/prepared, no successful payment, no card session younger than 1h.
- Offers (Teklifler): engine is lib/offer-rules.ts (pure, tested) used by quoteCart; kinds CHEAPEST_DISCOUNT / QUANTITY_PERCENT / BUNDLE_PRICE / SPEND_DISCOUNT, scope ALL / CATEGORIES (with sub-categories) / PRODUCTS, dates read as Turkey time (+03:00). Each unit gets at most one offer; best saving applied first. combinesWithCoupon=false keeps those units out of the coupon base. Order.offerSummary stores the applied labels. Migration 20261211200000_offer_kinds applied locally only. Coupon dates still parse datetime-local in server time (UTC on Vercel).
- Product images (admin): editor keeps an ordered list (components/admin/product-images.tsx); new files upload on save, then the form sends imageList JSON [{ref:"id:<id>"|"url:<path>", alt}]. lib/admin/product-images.ts planImages validates it (own ids only, local paths, max 8); list position = sortOrder, first = cover. Update runs delete/update in a transaction, then removes dropped /uploads files. Edit page keys ProductForm by updatedAt so state resets after save.

## Cart/wishlist ownership (2026-12-13)
- Bug: Cart and Wishlist were only cookie-bound (userId never set), so every account signed in on one browser shared one cart/list; login/logout did not switch them. Fix: `findCart`/`findWishlist` accept the cookie's row only when `userId` matches the signed-in customer (null for guests/admins), else the member's latest own row. Login/register call `adoptCart`/`adoptWishlist` (guest rows merge into the member's, unpaid orders' cartId follow) and end any previous account session; logout calls `forgetCart`/`forgetWishlist`. `placeOrder` takes `activeCartToken(userId)` and the tx re-checks `userId`. Verified in browser on local 51214 (A/B accounts + guest merge). No migration.
- Members signed in before this deploy whose cart is still unowned see an empty cart until they sign in again (then it is adopted).
- Moving to a VPS: `clientIp()` trusts the first `x-forwarded-for` entry (fine on Vercel). Behind nginx set it from `$remote_addr`, or rate limits/login lock can be bypassed by a forged header.
- 2026-12-13 · mail · Prod SMTP fails with `EAUTH 535` at `AUTH PLAIN`: server reachable, login refused → SMTP_USER/SMTP_PASSWORD in Vercel are wrong (owner must fix; env change needs a redeploy). `sendMail` now logs code/responseCode/command only (`src/lib/mail.ts`). Hobby plan keeps runtime logs ~30 min.

## Customizer demo (2026-12-14)

- `/kisisellestir` + `/kisisellestir/[slug]`: 3D customizer demo (three + @react-three/fiber 9 + drei 10, client-only via `next/dynamic` ssr:false). noindex, DEMO badge, add-to-cart disabled. Product is static mock data in `src/lib/customizer/demo-product.ts` (not in DB); pricing preview reuses `sizedLira` (`src/lib/customizer/design.ts`, tested).
- Stone is parametric (ExtrudeGeometry from cm sizes, 1 unit = 1 cm); marble/wood textures are procedural canvas placeholders (`components/customizer/textures.ts`), ~seconds on first load → replace with real slab photos. Laser text = canvas texture on zone planes; labels are sprites (drei `Html` caused React "synchronously unmount a root" errors).
- Raw assets from the owner go to `kisisellestirme-dosyalar/` (gitignored). Owner chose: one product first, table scene ("masa"), 3D scene (b) before photo backdrop, AR later; second+ text zone paid; prices/limits/fonts to become admin settings.
- Next: DB model + admin fields, product page "Kişiselleştir" button, server-side price/validation, cart/order with snapshot image + sizes, real assets.
- Local dev: `npx prisma dev` serves :51217; launch config `next-dev-localdb` injects that URL (local migrations were behind; applied with `migrate deploy` to local only).
- Table scene ("Masada gör"): plain backdrop by owner's choice (a room panorama was tried and rejected). Wood `public/customizer/masa-ahsap.jpg` and linen `keten.jpg` are CC0 Poly Haven textures (`wood_table_001`, `rough_linen`), lightened/recoloured with PIL. Text is free on the top face (drag/rotate in 3D, size in punto = 1/72 inch, stored as cm). Materials whose `map` arrives after load are keyed by texture uuid so three recompiles them.
