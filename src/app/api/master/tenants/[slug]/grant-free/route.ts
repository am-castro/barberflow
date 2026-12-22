import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_TEMPLATE_ID,
  isValidTemplateId,
  LANDING_TEMPLATES,
  type LandingTemplateId,
} from "@/config/templates";
import { AdminAuthError, verifySuperAdminRequest } from "@/lib/admin-auth";
import {
  getTenant,
  upsertTenant,
  type TenantPaymentRecord,
  type TenantPlan,
} from "@/lib/tenants-store";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const admin = await verifySuperAdminRequest(request);
    const { slug } = await context.params;
    const existing = await getTenant(slug);
    if (!existing) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      action?: "free_days" | "free_templates" | "free_plan";
      days?: number;
      reason?: string;
      templateIds?: string[];
      allTemplates?: boolean;
      activateTemplateId?: string;
      plan?: TenantPlan;
    };

    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const monthRef = `${now.getUTCFullYear()}-${String(
      now.getUTCMonth() + 1
    ).padStart(2, "0")}`;

    if (body.action === "free_days") {
      const days = Math.min(3650, Math.max(1, Math.round(Number(body.days) || 30)));
      const baseIso =
        existing.nextDueDate && existing.nextDueDate >= todayIso
          ? existing.nextDueDate
          : todayIso;
      const dt = new Date(`${baseIso}T12:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() + days);
      const nextDueDate = dt.toISOString().slice(0, 10);

      const entry: TenantPaymentRecord = {
        id: crypto.randomUUID(),
        monthRef,
        amountCents: 0,
        paidAt: now.toISOString(),
        method: `Cortesia Master (+${days}d grátis)`,
        notes:
          (body.reason ?? "").trim().slice(0, 180) ||
          `Liberado gratuitamente por ${admin.email}`,
      };

      const updated = await upsertTenant({
        ...existing,
        active: true,
        nextDueDate,
        paymentHistory: [entry, ...(existing.paymentHistory ?? [])],
      });

      return NextResponse.json({
        tenant: updated,
        message: `+${days} dias grátis liberados para "${updated.name}" (novo vencimento: ${nextDueDate
          .split("-")
          .reverse()
          .join("/")}).`,
      });
    }

    if (body.action === "free_templates") {
      const toGrant: LandingTemplateId[] = body.allTemplates
        ? LANDING_TEMPLATES.map((t) => t.id)
        : Array.isArray(body.templateIds)
          ? body.templateIds.filter((id): id is LandingTemplateId =>
              isValidTemplateId(String(id))
            )
          : [];

      const owned = Array.from(
        new Set<LandingTemplateId>([
          DEFAULT_TEMPLATE_ID,
          ...(existing.ownedTemplateIds ?? []),
          ...toGrant,
        ])
      );

      const activateId =
        body.activateTemplateId &&
        isValidTemplateId(body.activateTemplateId) &&
        owned.includes(body.activateTemplateId as LandingTemplateId)
          ? (body.activateTemplateId as LandingTemplateId)
          : existing.activeTemplateId ?? DEFAULT_TEMPLATE_ID;

      const updated = await upsertTenant({
        ...existing,
        ownedTemplateIds: owned,
        activeTemplateId: activateId,
      });

      return NextResponse.json({
        tenant: updated,
        message: body.allTemplates
          ? `Todos os templates foram liberados gratuitamente para "${updated.name}"!`
          : `Template(s) liberado(s) gratuitamente para "${updated.name}"!`,
      });
    }

    if (body.action === "free_plan") {
      const plan = body.plan;
      if (plan !== "essencial" && plan !== "profissional" && plan !== "multi") {
        return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
      }
      const updated = await upsertTenant({
        ...existing,
        plan,
      });
      return NextResponse.json({
        tenant: updated,
        message: `Plano "${plan}" liberado gratuitamente para "${updated.name}"!`,
      });
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao liberar cortesia.",
      },
      { status: 400 }
    );
  }
}
