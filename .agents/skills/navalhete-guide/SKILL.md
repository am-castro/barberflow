---
name: navalhete-guide
description: Reference guide for developing, debugging, and deploying the Navalhete multi-tenant barbershop SaaS (am-castro/barberflow).
---

# Navalhete Developer Skill

Use this skill whenever modifying, debugging, or deploying Navalhete (`am-castro/barberflow`).

## Core Architecture Map

- **Public SaaS**:
  - `/` (`src/app/page.tsx`) — Landing page (Header: `Testar` → `/barbearia-prime`, orange `Entrar` → `/login`; Plans → `/login?plano=...`)
  - `/login` & `/cadastro` (`src/components/UnifiedLoginOnboarding.tsx`) — Generic Google Login with auto-redirect + 4-step barbershop setup wizard (CPF/CNPJ, logo, hours, booking mode, plan)
  - `/contratos` (`src/app/contratos/page.tsx`) — Read-only Terms of Use, Contract model, Partner Terms
  - `/parceiros` (`src/app/parceiros/page.tsx`) — Partner registration & `?partner=CODE` link generator
- **Tenant Public**:
  - `/[slug]` (`src/app/[slug]/page.tsx`) — Barbershop landing page (supports `?previewTemplate=...&accent=...` and custom `accentColor`)
  - `/[slug]/agendar` (`src/app/[slug]/agendar/page.tsx`) — Multi-service online booking
- **Tenant Admin**:
  - `/[slug]/admin` (`src/app/[slug]/admin/page.tsx`) — 6-tab PWA nav (`Painel | Agenda | Clientes | Estoque | Financeiro | Config`) + header buttons (`Assinatura` / `Suporte`) + compact top license bar (`Estender Tempo`)
- **Platform Master**:
  - `/master` (`src/app/master/page.tsx`) — Barbershops management, `Liberar Grátis` modal, Payments, Support Tickets chat, Partners

## Deployment Checklist

1. Follow all rules in `AGENTS.md` (especially Next.js 16 `cacheComponents: true` guardrails and React Rules of Hooks).
2. Bump `APP_VERSION` and add a PT-BR entry at the top of `CHANGELOG` in `src/config/changelog.ts` (SemVer).
3. Run `npm run build` and verify exit code `0`.
4. Never stage `.env.local`. Commit and `git push origin main` (Vercel auto-deploys `https://navalhete.vercel.app`).
