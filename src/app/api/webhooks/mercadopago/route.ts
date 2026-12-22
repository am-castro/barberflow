import { NextRequest, NextResponse } from "next/server";
import {
  getMercadoPagoPayment,
  getMercadoPagoSubscription,
  isMercadoPagoConfigured,
  parseExternalReference,
} from "@/lib/mercadopago";
import {
  getTenant,
  grantTenantTemplate,
  recordTenantPayment,
  upsertTenant,
} from "@/lib/tenants-store";

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const queryType = searchParams.get("type") || searchParams.get("topic") || "";
  const queryId = searchParams.get("data.id") || searchParams.get("id") || "";

  try {
    if (!isMercadoPagoConfigured()) {
      return NextResponse.json({ ok: true, ignored: "mp_not_configured" });
    }

    const body = (await request.json().catch(() => ({}))) as {
      type?: string;
      topic?: string;
      data?: { id?: string | number };
      id?: string | number;
    };

    const eventType = body.type || body.topic || queryType;
    const resourceId = String(body.data?.id ?? body.id ?? queryId ?? "").trim();

    if (!resourceId) {
      return NextResponse.json({ ok: true, ignored: "no_id" });
    }

    // 1. Pagamento avulso (Pix ou parcela de assinatura)
    if (eventType === "payment") {
      const mpPay = await getMercadoPagoPayment(resourceId);
      const parsed = parseExternalReference(mpPay.externalReference);
      if (!parsed) {
        return NextResponse.json({ ok: true, ignored: "no_tenant_ref" });
      }

      if (mpPay.status === "approved") {
        // Compra de Template da Landing Page
        if (parsed.templateId) {
          await grantTenantTemplate(parsed.slug, parsed.templateId, true);
          return NextResponse.json({
            ok: true,
            handled: "template_purchase",
            templateId: parsed.templateId,
          });
        }

        const now = new Date();
        const monthRef =
          parsed.monthRef ||
          `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(
            2,
            "0"
          )}`;

        await recordTenantPayment(parsed.slug, {
          monthRef,
          amountCents: mpPay.amountCents,
          method:
            mpPay.paymentMethodId === "pix"
              ? "Pix (Mercado Pago)"
              : "Cartão (Mercado Pago)",
          notes: `Webhook Mercado Pago #${mpPay.id}`,
          mpPaymentId: mpPay.id,
          advanceNextDueDate: true,
          reactivateTenant: true,
        });
      }

      return NextResponse.json({ ok: true, handled: "payment", status: mpPay.status });
    }

    // 2. Assinatura recorrente (preapproval)
    if (
      eventType === "subscription_preapproval" ||
      eventType === "preapproval"
    ) {
      const sub = await getMercadoPagoSubscription(resourceId);
      const parsed = parseExternalReference(sub.externalReference);
      if (!parsed) {
        return NextResponse.json({ ok: true, ignored: "no_tenant_ref" });
      }

      const tenant = await getTenant(parsed.slug);
      if (!tenant) {
        return NextResponse.json({ ok: true, ignored: "tenant_not_found" });
      }

      const wasAuthorized = tenant.mpPreapprovalStatus === "authorized";
      await upsertTenant({
        ...tenant,
        mpPreapprovalId: sub.id,
        mpPreapprovalStatus: sub.status,
        ...(sub.payerEmail ? { mpPayerEmail: sub.payerEmail } : {}),
      });

      if (sub.status === "authorized" && !wasAuthorized) {
        const now = new Date();
        const monthRef = `${now.getUTCFullYear()}-${String(
          now.getUTCMonth() + 1
        ).padStart(2, "0")}`;
        await recordTenantPayment(parsed.slug, {
          monthRef,
          amountCents: sub.amountCents,
          method: "Crédito Recorrente (Mercado Pago)",
          notes: `Assinatura recorrente ${sub.id} autorizada`,
          mpPaymentId: `sub-${sub.id}-${monthRef}`,
          advanceNextDueDate: true,
          reactivateTenant: true,
        });
      }

      return NextResponse.json({
        ok: true,
        handled: "subscription_preapproval",
        status: sub.status,
      });
    }

    return NextResponse.json({ ok: true, ignored: eventType || "unknown" });
  } catch (err) {
    console.error("[MercadoPago Webhook] Error:", err);
    // Retorna 200/500 controlado — Mercado Pago faz retry em 500
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook error" },
      { status: 500 }
    );
  }
}
