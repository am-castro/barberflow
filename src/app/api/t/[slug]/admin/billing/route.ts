import { NextRequest, NextResponse } from "next/server";
import { SAAS_PLANS } from "@/config/barbershop";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { evaluateTenantBilling } from "@/lib/billing";
import {
  getMercadoPagoPayment,
  getMercadoPagoSubscription,
  isMercadoPagoConfigured,
} from "@/lib/mercadopago";
import {
  getTenant,
  recordTenantPayment,
  upsertTenant,
  type TenantPlan,
} from "@/lib/tenants-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  const checkPaymentId = (searchParams.get("checkPaymentId") ?? "").trim();
  const syncSubscription = searchParams.get("syncSubscription") === "1";

  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug, { allowWhenLocked: true });
    let tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    let paymentCheckedStatus: string | null = null;

    // Verifica um pagamento Pix específico em tempo real no Mercado Pago
    if (checkPaymentId && isMercadoPagoConfigured()) {
      try {
        const mpPay = await getMercadoPagoPayment(checkPaymentId);
        paymentCheckedStatus = mpPay.status;
        if (mpPay.status === "approved") {
          const now = new Date();
          const monthRef = `${now.getUTCFullYear()}-${String(
            now.getUTCMonth() + 1
          ).padStart(2, "0")}`;
          tenant = await recordTenantPayment(slug, {
            monthRef,
            amountCents: mpPay.amountCents,
            method: mpPay.paymentMethodId === "pix" ? "Pix (Mercado Pago)" : "Cartão (Mercado Pago)",
            notes: `Pagamento #${mpPay.id} aprovado automaticamente`,
            mpPaymentId: mpPay.id,
            advanceNextDueDate: true,
            reactivateTenant: true,
          });
        }
      } catch {
        // Ignora erro pontual de consulta
      }
    }

    // Sincroniza assinatura recorrente (cartão de crédito) ao retornar do checkout
    if (
      syncSubscription &&
      tenant.mpPreapprovalId &&
      isMercadoPagoConfigured()
    ) {
      try {
        const sub = await getMercadoPagoSubscription(tenant.mpPreapprovalId);
        const wasAuthorized = tenant.mpPreapprovalStatus === "authorized";
        tenant = await upsertTenant({
          ...tenant,
          mpPreapprovalStatus: sub.status,
          ...(sub.payerEmail ? { mpPayerEmail: sub.payerEmail } : {}),
        });
        if (sub.status === "authorized" && !wasAuthorized) {
          const now = new Date();
          const monthRef = `${now.getUTCFullYear()}-${String(
            now.getUTCMonth() + 1
          ).padStart(2, "0")}`;
          tenant = await recordTenantPayment(slug, {
            monthRef,
            amountCents: sub.amountCents,
            method: "Crédito Recorrente (Mercado Pago)",
            notes: `Assinatura ${sub.id} autorizada`,
            mpPaymentId: `sub-${sub.id}-${monthRef}`,
            advanceNextDueDate: true,
            reactivateTenant: true,
          });
        }
      } catch {
        // Ignora erro pontual de consulta
      }
    }

    // Garante que barbearias antigas também tenham seu código de convite exclusivo
    if (!tenant.inviteCode) {
      tenant = await upsertTenant({ ...tenant });
    }

    const billing = evaluateTenantBilling(tenant);

    return NextResponse.json({
      billing,
      mpConfigured: isMercadoPagoConfigured(),
      paymentCheckedStatus,
      plans: SAAS_PLANS,
      tenant: {
        slug: tenant.slug,
        name: tenant.name,
        ownerName: tenant.ownerName ?? null,
        documentId: tenant.documentId ?? null,
        plan: tenant.plan,
        active: tenant.active,
        trialEndsAt: tenant.trialEndsAt,
        nextDueDate: tenant.nextDueDate,
        paymentHistory: tenant.paymentHistory ?? [],
        mpPreapprovalId: tenant.mpPreapprovalId ?? null,
        mpPreapprovalStatus: tenant.mpPreapprovalStatus ?? null,
        refundStatus: tenant.refundStatus ?? "none",
        refundRequestedAt: tenant.refundRequestedAt ?? null,
        inviteCode: tenant.inviteCode ?? null,
        referralRewardsCount: tenant.referralRewardsCount ?? 0,
      },
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao carregar assinatura." },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

    const body = (await request.json()) as { plan?: string };
    const plan = body.plan;
    if (plan !== "essencial" && plan !== "profissional" && plan !== "multi") {
      return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
    }

    const updated = await upsertTenant({
      ...tenant,
      plan: plan as TenantPlan,
    });

    return NextResponse.json({
      plan: updated.plan,
      billing: evaluateTenantBilling(updated),
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao atualizar plano." },
      { status: 400 }
    );
  }
}
