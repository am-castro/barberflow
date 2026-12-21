import { NextRequest, NextResponse } from "next/server";
import { getSaasPlanById } from "@/config/barbershop";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  cancelMercadoPagoSubscription,
  createMercadoPagoSubscription,
  isMercadoPagoConfigured,
} from "@/lib/mercadopago";
import { getTenant, upsertTenant, type TenantPlan } from "@/lib/tenants-store";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug, {
      allowWhenLocked: true,
    });
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    if (!isMercadoPagoConfigured()) {
      return NextResponse.json(
        {
          error:
            "Integração Mercado Pago ainda não ativada no servidor (configure MERCADOPAGO_ACCESS_TOKEN).",
          mpConfigured: false,
        },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      planId?: string;
      payerEmail?: string;
    };

    const plan = getSaasPlanById(body.planId || tenant.plan);
    const payerEmail =
      (body.payerEmail ?? "").trim() ||
      tenant.mpPayerEmail ||
      user.email ||
      "";

    if (!payerEmail || !payerEmail.includes("@")) {
      return NextResponse.json(
        { error: "Informe um e-mail válido para a assinatura recorrente." },
        { status: 400 }
      );
    }

    const sub = await createMercadoPagoSubscription({
      slug: tenant.slug,
      tenantName: tenant.name,
      planId: plan.id,
      planName: plan.name,
      amountCents: plan.priceCents,
      payerEmail,
    });

    await upsertTenant({
      ...tenant,
      plan: plan.id as TenantPlan,
      mpPreapprovalId: sub.preapprovalId,
      mpPreapprovalStatus: sub.status,
      mpPayerEmail: payerEmail,
    });

    return NextResponse.json({
      subscription: sub,
      plan: {
        id: plan.id,
        name: plan.name,
        priceCents: plan.priceCents,
        priceLabel: plan.priceLabel,
      },
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao iniciar assinatura recorrente no Mercado Pago.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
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

    if (tenant.mpPreapprovalId && isMercadoPagoConfigured()) {
      await cancelMercadoPagoSubscription(tenant.mpPreapprovalId).catch(
        () => {}
      );
    }

    await upsertTenant({
      ...tenant,
      mpPreapprovalStatus: "cancelled",
    });

    return NextResponse.json({ ok: true, status: "cancelled" });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao cancelar assinatura recorrente.",
      },
      { status: 400 }
    );
  }
}
