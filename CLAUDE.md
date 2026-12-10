# Yanmersanhome — Claude Code instructions

Single-seller Turkish e-commerce store (marble, wood, personal products). Turkish UI, TRY currency.
Next.js rules (auto-managed by `next dev`): @AGENTS.md

## Stack

- Next.js 16.4 App Router, React 19.3, TypeScript strict, Tailwind 4 (turbopack loader), Zod 4.
- `next.config.ts`: `cacheComponents: true`, `partialPrefetching: true`, images `unoptimized`.
- Backend = Server Actions (`actions.ts` next to routes) + Route Handlers. No separate API server.
- PostgreSQL (Neon in prod, `npx prisma dev` locally) via Prisma 7 + `@prisma/adapter-pg`. Client in `src/lib/db.ts`, generated to `src/generated/prisma`.
- Mail: nodemailer (`src/lib/mail.ts`). Payments: adapter in `src/lib/payments/` — `mock` by default; iyzico/PayTR stubs refuse live charges.
- Hosting target: Vercel.

## Layout

- `src/app/(store)/` storefront, Turkish slugs: `urun` product, `kategori`, `sepet` cart, `odeme` checkout, `siparis/[token]` order, `hesap` account, `istek-listesi` wishlist, `ara` search, legal pages (`gizlilik`, `mesafeli-satis`, `teslimat-iade`, `hakkimizda`).
- `src/app/admin/` panel (`(panel)/urunler|kategoriler|siparisler|kuponlar|teklifler`, login `giris`). `src/proxy.ts` only redirects when the session cookie is missing — real authorization must happen server-side in every action/page.
- `src/app/api/payments/callback`, `src/app/feed/google` (merchant feed), `src/app/uploads/[name]` (DB-stored images), `sitemap.ts`, `robots.ts`.
- `src/lib/` domain logic (cart, order, quote, catalog, auth, payments, *-schema.ts Zod schemas). Tests sit beside code as `*.test.ts`.
- `src/components/storefront|admin`. `prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.ts`.

## Do not read (token + safety)

- `node_modules/` (exception: `node_modules/next/dist/docs/` for Next APIs), `.next/`, `src/generated/`, `package-lock.json`, `tsconfig.tsbuildinfo`, `public/` binaries.
- `.env` and other env files with values — never read, print or log them. `.env.example` documents variables.
- `PROJECT.md` is the 27 KB product spec (Turkish). Grep its headings and read only the section you need.
- Use the schema (`prisma/schema.prisma`) instead of generated Prisma types.

## Commands

- `npm run dev` · `npm test` (node:test via tsx, `src/lib/**/*.test.ts`) · `npm run lint` · `npx tsc --noEmit` · `npm run format:check`
- DB: `npx prisma validate`, `npx prisma migrate status`; `npm run db:migrate` (dev only), `npm run db:seed`.
- WARNING: `npm run build` runs `prisma migrate deploy` against `DATABASE_URL`. For a compile check use `npx next build` only when the DB target is local.
- Shell is Windows; prefer cross-platform npm/npx commands.

## Conventions

- TypeScript strict, no unnecessary `any`, no new abstractions or packages without need. Prettier (double quotes, trailing commas, 80 cols) — a hook formats edited files.
- Validate all input on the server with Zod (`*-schema.ts`). User-facing text in Turkish.
- Schema changes only through Prisma migrations. Never edit applied migrations.
- Keep mock data clearly separate from real data; never present unfinished features as working.
- Before claiming done: `npm test`, `npm run lint`, `npx tsc --noEmit` must pass.

## Security (never trade these for tokens)

- Every admin Server Action/page checks the session + `ADMIN` role server-side.
- Prices, totals, coupons and stock are computed server-side only; never trust client amounts.
- Payment callbacks: signature verification + idempotent settlement; no fake success.
- Passwords: scrypt (`src/lib/password.ts`); sessions: httpOnly cookies; login lockout via `LoginAttempt`.
- Uploads: type/size checks. JSON-LD via `components/storefront/json-ld.tsx` (escapes `<`).
- No secrets in code, logs, errors or this repo's docs. Don't log PII.

## SEO

- Per-page `generateMetadata` (title, description, canonical, Open Graph), Product + BreadcrumbList JSON-LD, `sitemap.ts`, `robots.ts` (private routes disallowed), image alt text, SSR, `lang="tr"`, Core Web Vitals on mobile.

## Business rules

- Shipping fee and free-shipping threshold come from site settings, never hard-coded.
- Legal identity (company name, tax no., address) is not available yet: keep placeholders, never invent them. KVKK, mesafeli satış and cookie consent must stay accurate.
- Variants are optional (size/colour/finish), not clothing sizes.

## Working efficiently

- Search with Grep/Glob for symbols before opening files; read line ranges, not whole large files.
- Grep follows `.gitignore`; Glob does NOT. Always pass Glob a `path` (`src`, `prisma`, `docs`, `.claude`) or a rooted pattern like `src/**/*.tsx` — never a bare `**/…` from the repo root, which walks `node_modules/`, `.next/` and `src/generated/`.
- Don't re-read files already read this session unless they changed.
- Load skills only when the task matches (audit: `web-quality-audit`, `seo`, `accessibility`, `commerce-audit`; perf: `next-performance`; DB: `prisma-*`, `supabase-postgres-best-practices`; bugs: `systematic-debugging`). Built-ins: `/security-review`, `/review`.
- Browser checks: chrome-devtools MCP (Lighthouse, traces, console, network). Next runtime errors/routes: next-devtools MCP. Library docs: context7 MCP (Next docs are local).
- Record durable findings and decisions briefly in `docs/claude-knowledge.md`; check it before re-investigating.
