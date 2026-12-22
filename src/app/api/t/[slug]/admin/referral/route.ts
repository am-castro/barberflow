import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { evaluateTenantBilling } from "@/lib/billing";
import { listPartners } from "@/lib/partners-store";
import {
  getTenant,
  getTenantByInviteCode,
  upsertTenant,
} from "@/lib/tenants-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  void searchParams;

  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug, { allowWhenLocked: true });
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }
    const billing = evaluateTenantBilling(tenant);

    return NextResponse.json({
      hasPaidBefore: billing.hasPaidBefore,
      referredByPartnerCode: tenant.referredByPartnerCode ?? "",
      referredByTenantSlug: tenant.referredByTenantSlug ?? "",
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao consultar código de indicação." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug, { allowWhenLocked: true });
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const billing = evaluateTenantBilling(tenant);
    if (billing.hasPaidBefore) {
      return NextResponse.json(
        {
          error:
            "O código de parceiro só pode ser informado antes do primeiro pagamento.",
        },
        { status: 400 }
      );
    }

    const body = (await request.json()) as { code?: string };
    const cleanCode = String(body.code ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");

    if (!cleanCode) {
      const updated = await upsertTenant({
        ...tenant,
        referredByPartnerCode: "",
        referredByTenantSlug: "",
      });
      return NextResponse.json({
        ok: true,
        referredByPartnerCode: "",
        referredByTenantSlug: "",
        message: "Código de indicação removido.",
        tenantSlug: updated.slug,
      });
    }

    // 1. Verifica se é código de um parceiro ativo
    const partners = await listPartners();
    const partner = partners.find(
      (p) => p.active && p.referralCode.toUpperCase() === cleanCode
    );
    if (partner) {
      await upsertTenant({
        ...tenant,
        referredByPartnerCode: partner.referralCode,
        referredByTenantSlug: "",
      });
      return NextResponse.json({
        ok: true,
        type: "partner",
        referrerName: partner.name,
        referredByPartnerCode: partner.referralCode,
        message: `Código do parceiro "${partner.name}" (${partner.referralCode}) vinculado com sucesso!`,
      });
    }

    // 2. Verifica se é código de convite de outra barbearia
    const refShop = await getTenantByInviteCode(cleanCode);
    if (refShop && refShop.slug !== tenant.slug) {
      await upsertTenant({
        ...tenant,
        referredByPartnerCode: "",
        referredByTenantSlug: refShop.slug,
      });
      return NextResponse.json({
        ok: true,
        type: "barbershop",
        referrerName: refShop.name,
        referredByTenantSlug: refShop.slug,
        message: `Convite da barbearia "${refShop.name}" vinculado com sucesso!`,
      });
    }

    return NextResponse.json(
      {
        error: `Código "${cleanCode}" não encontrado. Confira se foi digitado corretamente.`,
      },
      { status: 404 }
    );
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao salvar código de indicação.",
      },
      { status: 400 }
    );
  }
}
