---
description: Complete agent rules, architecture, and Next.js 16 guardrails for Navalhete (multi-tenant barbershop SaaS).
---

# Navalhete (`am-castro/barberflow`) — Agent Rules & Architecture

**Navalhete** is a production multi-tenant SaaS platform for barbershops.
- **Live URL**: `https://navalhete.vercel.app`
- **GitHub Repo**: `am-castro/barberflow` (Vercel auto-deploys from `main`)
- **Firebase Project**: `navalho-app` (Firestore multi-tenant collections under `tenants/{slug}/...`)
- **Master / Super Admin**: `antoniomarcos.mc36@gmail.com`

---

## Non-Negotiable Engineering Rules

1. **Multi-Tenant Isolation**:
   - NEVER read or write root business collections (`appointments`, `customers`, `gallery`, `settings`, `inventory`).
   - All barbershop data MUST live strictly under `tenants/{slug}/...`.
   - Global SaaS collections in `navalho-app` are ONLY: `tenants`, `support_tickets`, `partners`, `partner_referrals`.
2. **Never commit `.env.local`** or print secret tokens (`MERCADOPAGO_ACCESS_TOKEN`, Firebase keys).
3. **Always run `npm run build`** and verify 0 TypeScript/Turbopack errors before committing and pushing to `main`.
4. **Always update `src/config/changelog.ts` using SemVer (`major.minor.patch`)** whenever shipping changes:
   - `patch` (`1.0.x`): bug fixes, small UI/text tweaks.
   - `minor` (`1.x.0`): new user-facing features.
   - `major` (`x.0.0`): breaking or major platform overhauls.
   - Bump `APP_VERSION` and add a clear **PT-BR** entry at the top of `CHANGELOG`.
   - The "Novidades" modal shows all unseen versions and ONLY marks as seen when clicking **"Entendi"** (not `X`).
5. **Communication**: Respond concisely in **Portuguese (PT-BR)**.

---

## Next.js 16 (`cacheComponents: true`) & React Guardrails

- **NEVER** export `export const dynamic = "force-dynamic"` in Route Handlers (breaks Turbopack build).
- In `GET` Route Handlers, ALWAYS read `const { searchParams } = new URL(request.url)` **before** `try { ... }`.
- **NEVER** call `new Date()` directly during Client Component render — wrap date/time initialization in `useEffect`.
- **NEVER** import server-only modules (`fs/promises`, `*-store.ts` runtime values) into Client Components — keep shared types/constants in `src/config/barbershop.ts`.
- **NEVER** write `undefined` property values to Firestore `setDoc`.
- **React Rules of Hooks**: ALWAYS declare all `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef` hooks **strictly BEFORE any early `if (...) return (...)`** statement.
- **Firebase Auth Google Sign-In**: ALWAYS store `Auth` in a `useRef` during `useEffect` and call `signInWithPopup(authRef.current, provider)` **synchronously** inside `onClick` (zero `await` before `signInWithPopup`) so browsers never block the popup (`auth/popup-blocked`).
- **Fixed Modals inside animated/scrollable containers**: Render modals with `createPortal(..., document.body)` and `fixed inset-0 z-[100]` so CSS `transform` animations never break viewport centering.

---

## Key Platform Features & Conventions

- **Unified Login & 4-Step Onboarding (`/login`, `/cadastro`, `/api/onboarding`)**:
  - Google Sign-In identifies existing barbershops and auto-redirects (1 shop → `/{slug}/admin`, 2+ shops → selector, 0 shops → 4-step wizard with Name, Slug, Logo, Owner Name, CPF/CNPJ, WhatsApp, Booking Mode, Hours, Plan).
  - Demo tenant (`barbearia-prime`) is read-only for anonymous visitors (never writes to Firestore).
- **30-Day Free Trial, Paywall & Mercado Pago Billing (`src/lib/billing.ts`, `src/lib/mercadopago.ts`)**:
  - Plans (Launch Pricing in `src/config/barbershop.ts`): Essencial (`R$ 39/mês`), Profissional (`R$ 49/mês`), Rede (`R$ 89/mês`).
  - New tenants start with **30 free trial days** (`trialEndsAt`). No post-payment 30-day refund (the 30-day free trial is the evaluation period).
  - Buying time **adds `+30 days`** directly onto the remaining balance (`nextDueDate`).
  - When expired/overdue, public site (`/[slug]`, `/[slug]/agendar`) and admin APIs lock automatically — **EXCEPT** Billing (`/api/t/[slug]/admin/billing/*`) and Support Tickets (`/api/t/[slug]/admin/tickets`), which stay unlocked so the owner can pay or contact support.
  - Payments via **Mercado Pago Pix** (QR Code + Copia e Cola + live check) and **Recurring Credit Card** (`preapproval`), plus **Template Pix** purchases (`/api/t/[slug]/admin/template/purchase`) and automatic Webhook (`/api/webhooks/mercadopago`).
  - Required Vercel env var: `MERCADOPAGO_ACCESS_TOKEN`.
- **Terms of Use & Contracts (`/contratos`, `src/lib/contracts.ts`)**:
  - `/contratos` is **read-only** (no user-editable contract form).
  - The nominal client contract is filled and unlocked **automatically** in `AdminBillingTab.tsx` **only after the first payment is confirmed**, using `ownerName` and `documentId` (CPF/CNPJ).
- **Referral & Partner Links (`ReferralTracker.tsx`, `partners-store.ts`, `tenants-store.ts`)**:
  - Partners: `/?partner=CODE` → on the referred barbershop's **1st paid invoice**, automatically records a `"closed"` commission (100% of 1st month) in `partner_referrals`.
  - Barbershops: `/?invite=CODE` (unique `inviteCode` per tenant) → on the invited barbershop's **1st paid invoice**, automatically credits **+30 free days** to the referring barbershop.
- **Custom Primary Accent Color (`src/lib/accent-theme.ts`)**:
  - Configurable in `Config → Ajustes` (default Orange `#F97316`, presets Green, Blue, Purple, Red, Gold + custom picker). Dynamically updates Tailwind v4 `--color-orange-*` CSS tokens across Admin, Landing Page, and Booking Page.
  - Template Store (`AdminTemplateStoreSection.tsx`) includes live **Visualizar Preview** (`/{demoSlug}?previewTemplate=...&accent=...`) and Mercado Pago Pix checkout.
- **Master Panel (`/master`)**:
  - Super Admin (`antoniomarcos.mc36@gmail.com`) can manage tenants, view/reply Support Tickets, manage Partners, record payments, and **grant free items** (`Liberar Grátis` → `/api/master/tenants/[slug]/grant-free`: free days, individual/all templates, plan upgrades).
- **Admin Lists & Analytics**:
  - Agenda & Clientes use `<PaginationBar />` (default `25`, options `[10, 20, 25, 30, 50, 100]`).
  - Screen usage analytics (`Config → Uso`) is visible ONLY to `antoniomarcos.mc36@gmail.com` and ignores the dev email's own clicks.
  - Cloud & Google Drive backups keep **7-day retention**.
