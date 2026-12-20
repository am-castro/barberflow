---
name: navalho-tenant-ops
description: >-
  Operational runbook for managing barbershops (tenants), demo seed data,
  branding logos, employee access, and Firestore maintenance in Navalho.
---

# Navalho — Tenant Operations & Demo Seed Skill

## Creating or Editing a Barbershop
- **UI**: Go to `https://navalho.vercel.app/master` logged in as `antoniomarcos.mc36@gmail.com` or `amkingplayer@gmail.com`.
- Click **+ Nova Barbearia** to set `name`, `slug` (`/{slug}`), `plan` (`essencial` | `profissional` | `multi`), `logoUrl` (uploaded Base64), `address`, `mapsUrl`, `active`, and initial `adminEmails`.
- To disable a barbershop without deleting its data, click the **Power** toggle (`PATCH /api/master/tenants/{slug}` with `{ active: false }`).

## Barbershop Self-Service Settings (`/{slug}/admin` → Config → Acessos)
Each barbershop admin can independently manage:
1. **Fluxo de Agendamento**: `"direct_confirm"` (saves directly as `pending` for 1-click approve/reject) vs `"whatsapp_manual"` (formatted WhatsApp message + parser).
2. **Logo da Barbearia**: Upload/remove custom logo (`PUT /api/t/{slug}/admin/branding`, auto-compressed to Base64 <= 750 KB).
3. **Equipe e Funcionários Autorizados**: Add/remove employee Google emails (`PUT /api/t/{slug}/admin/access`).
4. **Métodos de Pagamento & Taxas**: Supports decimal fees like `0.37%`.
5. **Mensagens Automáticas (Macros)** & **Backups (JSON / Google Drive / Daily Cloud)**.

## Demo Tenant (`barbearia-prime`) Rules
- **Seed file**: `src/lib/demo-seed.ts` (`ensureDemoTenantSeeded()`).
- **Phone Number Policy**: ALWAYS use strictly fictitious, non-existent phone numbers (`00900000000` for the shop, `00900000001`–`00900000016` for demo customers). NEVER use real DDDs or real numbers.
- **Open Admin Demo**: `barbearia-prime/admin` intentionally skips login so prospective barbershop owners can explore the dashboard and agenda live.
