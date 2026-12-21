import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { evaluateTenantBilling } from "@/lib/billing";
import {
  cancelMercadoPagoSubscription,
  isMercadoPagoConfigured,
  refundMercadoPagoPayment,
} from "@/lib/mercadopago";
import { getTenant, upsertTenant } from "@/lib/tenants-store";

export async function POST(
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
    if (!billing.canRequestRefund) {
      return NextResponse.json(
        {
          error:
            "O pedido de reembolso está disponível apenas nos primeiros 30 dias após o primeiro pagamento confirmado.",
        },
        { status: 400 }
      );
    }

    // Cancela recorrência ativa se houver
    if (tenant.mpPreapprovalId && isMercadoPagoConfigured()) {
      await cancelMercadoPagoSubscription(tenant.mpPreapprovalId).catch(
        () => {}
      );
    }

    let refundedAutomatically = false;
    const mpId = tenant.mpLastPaymentId;
    if (mpId && /^\d+$/.test(mpId) && isMercadoPagoConfigured()) {
      try {
        await refundMercadoPagoPayment(mpId);
        refundedAutomatically = true;
      } catch {
        // Fallback: registra solicitação para tratamento manual pelo Master
      }
    }

    const updated = await upsertTenant({
      ...tenant,
      active: false,
      mpPreapprovalStatus: tenant.mpPreapprovalId ? "cancelled" : tenant.mpPreapprovalStatus,
      refundRequestedAt: new Date().toISOString(),
      refundStatus: refundedAutomatically ? "refunded" : "requested",
    });

    return NextResponse.json({
      ok: true,
      refundedAutomatically,
      refundStatus: updated.refundStatus,
      message: refundedAutomatically
        ? "Reembolso aprovado automaticamente pelo Mercado Pago e assinatura cancelada."
        : "Solicitação de reembolso registrada! Nossa equipe foi notificada e fará o estorno integral.",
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
            : "Erro ao solicitar reembolso.",
      },
      { status: 400 }
    );
  }
}
