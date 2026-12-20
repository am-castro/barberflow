---
name: navalho-saas
description: >-
  Core development and deployment runbook for the Navalho multi-tenant SaaS
  barbershop platform (barberflow/). Use when modifying pages, APIs, Firestore
  stores, auth, themes, or deploying Navalho.
---

# Navalho SaaS — Development & Deployment Skill

## Key Directories & Files
- **Config & Plans**: `src/config/barbershop.ts` (`SAAS_INFO`, `SAAS_PLANS`, `BOOKING_MODE_OPTIONS`, `DEFAULT_PAYMENT_METHODS`, `DEVELOPER_INFO`).
- **Auth & Isolation**: `src/lib/admin-auth.ts` (`SUPER_ADMIN_EMAILS`, `verifySuperAdminRequest`, `verifyTenantAdminRequest`).
- **Stores (all take `slug: string` as first arg)**:
  - `src/lib/tenants-store.ts`
  - `src/lib/appointments-store.ts`
  - `src/lib/customers-store.ts`
  - `src/lib/catalog-store.ts`
  - `src/lib/settings-store.ts`
  - `src/lib/gallery-store.ts`
  - `src/lib/backup-store.ts`
  - `src/lib/demo-seed.ts`
- **Pages**:
  - `src/app/page.tsx` — Commercial SaaS landing page (8 short animated sections + fade-in skull logo).
  - `src/app/master/page.tsx` — Super Admin dashboard (create/edit/toggle/delete barbershops + initial `adminEmails`).
  - `src/app/[slug]/page.tsx` — Tenant landing page (wrapped in `<Suspense>` for Next.js 16 `useParams()`).
  - `src/app/[slug]/agendar/page.tsx` — Tenant booking + "Meus Agendamentos".
  - `src/app/[slug]/admin/page.tsx` — Tenant 6-tab PWA admin (`Painel`, `Agenda`, `Clientes`, `Catálogo`, `Fotos`, `Config`).
- **APIs**:
  - `/api/master/tenants` and `/api/master/tenants/[slug]`
  - `/api/t/[slug]/info`, `availability`, `catalog`, `settings`, `gallery`, `appointments`
  - `/api/t/[slug]/admin/access`, `branding`, `appointments`, `customers`, `backup`, `backup/google-drive`
  - `/api/cron/daily-backup` (loops all active tenants daily).

## Adding a New Feature Safely
1. **Shared types/constants** go in `src/config/barbershop.ts` (never import `*-store.ts` runtime values into Client Components).
2. **Store function** takes `slug: string` and reads/writes `doc(db, "tenants", slug, ...)`. Never write `undefined` fields to Firestore.
3. **API route**:
   - Do NOT add `export const dynamic = "force-dynamic"`.
   - Read `const { searchParams } = new URL(request.url)` before `try`.
   - Always `await context.params` to read `slug` (and `id`).
   - Protect admin routes with `await verifyTenantAdminRequest(request, slug)`.
4. **Client UI**:
   - Accept `slug` prop and call `/api/t/${encodeURIComponent(slug)}/...`.
   - Verify contrast in both Dark and Light (`html[data-theme="light"]`) modes.
   - If using `useParams()` or `useSearchParams()`, wrap the inner component in `<Suspense>`.

## Validation & Deploy
```bash
cd /home/marcos/projects/composers/postgresql/barberflow
npm run build
git status --short
git add -A && git commit -m "feat: ..." && git push origin main
```
Vercel auto-deploys `main` to `https://navalho.vercel.app`.
If adding a new custom domain in Vercel, also add it to **Firebase Console → `lorak-barbearia` → Authentication → Settings → Authorized domains**.
