import { NextRequest, NextResponse } from "next/server";
import { getSaasPlanById } from "@/config/barbershop";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  createMercadoPagoPixPayment,
  isMercadoPagoConfigured,
} from "@/lib/mercadopago";
import { getTenant } from "@/lib/tenants-store";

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
            "Integração Mercado Pago ainda não ativada no servidor (configure MERCADOPAGO_ACCESS_TOKEN). Enquanto isso, você pode pagar via WhatsApp abaixo.",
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
      "financeiro@navalhete.app";

    const now = new Date();
    const monthRef = `${now.getUTCFullYear()}-${String(
      now.getUTCMonth() + 1
    ).padStart(2, "0")}`;

    const pix = await createMercadoPagoPixPayment({
      slug: tenant.slug,
      tenantName: tenant.name,
      planId: plan.id,
      planName: plan.name,
      amountCents: plan.priceCents,
      payerEmail,
      payerName: user.displayName || tenant.name,
      monthRef,
    });

    return NextResponse.json({
      pix,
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
            : "Erro ao gerar cobrança Pix no Mercado Pago.",
      },
      { status: 400 }
    );
  }
}
