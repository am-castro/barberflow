---
description: Dedicated agent rules and architecture constraints for Navalho (multi-tenant barbershop SaaS).
---

# Navalho SaaS — Project Agent Rules

You are working on **Navalho** (`barberflow/`), a multi-tenant barbershop SaaS platform deployed at **`https://navalho.vercel.app`** (GitHub: `am-castro/barberflow`, Vercel project: `navalho`).

## Architecture & Strict Tenant Isolation
- **Every barbershop lives at `/{slug}`** (`/{slug}`, `/{slug}/agendar`, `/{slug}/admin`).
- **All tenant data in Firestore MUST stay strictly inside `tenants/{slug}/...`**:
  - `tenants/{slug}` — tenant profile, `active`, `plan`, `logoUrl`, `adminEmails`
  - `tenants/{slug}/appointments/{id}`
  - `tenants/{slug}/customers/{phone}`
  - `tenants/{slug}/gallery/{id}`
  - `tenants/{slug}/settings/catalog`
  - `tenants/{slug}/settings/schedule`
  - `tenants/{slug}/backups/{YYYY-MM-DD}`
- **Every `/api/t/[slug]/admin/*` endpoint MUST call `verifyTenantAdminRequest(request, slug)`** from `src/lib/admin-auth.ts`.
- **Every `/api/master/*` endpoint MUST call `verifySuperAdminRequest(request)`** (restricted to `antoniomarcos.mc36@gmail.com` and `amkingplayer@gmail.com`).
- **Demo Tenant (`barbearia-prime`)**:
  - `barbearia-prime/admin` allows open read/write demo access without Google login (`verifyTenantAdminRequest` allows `slug === SAAS_INFO.demoSlug`).
  - Demo data MUST ONLY use strictly fictitious phone numbers (`00900000000`–`00900000016`) — never real phone numbers.

## UI, Branding & Theme Rules
- **Brand**: **Navalho** — pirate skull logo at `public/logo-navalho.jpg`; demo barbershop logo at `public/logo-prime-club.jpg`.
- **Light & Dark Theme**: Controlled via `html[data-theme="light"]` in `src/app/globals.css` and `src/components/ThemeToggle.tsx` (`localStorage` key `navalho_theme`). Every new page header MUST include `<ThemeToggle />` and remain legible in both dark and light modes.
- **Commercial Landing Page (`/`)**: Keep copy short, sales-driven, and completely free of technical jargon (no "PWA", "JSON", "multi-tenant", "parser", "isolamento de banco").
- **Booking Modes per Barbershop**: `bookingMode` in `tenants/{slug}/settings/schedule` supports `"direct_confirm"` (saves directly as `pending` for 1-click approve/reject) and `"whatsapp_manual"` (opens formatted WhatsApp message for manual parsing).

## Verification Before Pushing
1. Run `npm run build` inside `barberflow/` (must pass with 0 TypeScript and Turbopack errors).
2. Confirm `git status` does not stage `.env.local` or `.local-*.json`.
3. Push to `origin main` -> Vercel automatically deploys to `https://navalho.vercel.app`.
