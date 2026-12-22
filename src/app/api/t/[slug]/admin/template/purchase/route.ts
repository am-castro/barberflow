import { NextRequest, NextResponse } from "next/server";
import { getTemplateById, isValidTemplateId } from "@/config/templates";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  createMercadoPagoTemplatePixPayment,
  getMercadoPagoPayment,
  isMercadoPagoConfigured,
  parseExternalReference,
} from "@/lib/mercadopago";
import { getTenant, grantTenantTemplate } from "@/lib/tenants-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  const paymentId = (searchParams.get("paymentId") ?? "").trim();

  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);

    if (!paymentId) {
      return NextResponse.json(
        { error: "Informe o paymentId." },
        { status: 400 }
      );
    }

    if (!isMercadoPagoConfigured()) {
      return NextResponse.json(
        { error: "Mercado Pago não configurado no servidor." },
        { status: 503 }
      );
    }

    const mpPay = await getMercadoPagoPayment(paymentId);
    const parsed = parseExternalReference(mpPay.externalReference);

    if (
      mpPay.status === "approved" &&
      parsed &&
      parsed.slug === slug &&
      parsed.templateId &&
      isValidTemplateId(parsed.templateId)
    ) {
      const updated = await grantTenantTemplate(slug, parsed.templateId, true);
      return NextResponse.json({
        status: "approved",
        granted: true,
        templateId: parsed.templateId,
        ownedTemplateIds: updated.ownedTemplateIds ?? [],
        activeTemplateId: updated.activeTemplateId,
      });
    }

    return NextResponse.json({
      status: mpPay.status,
      granted: false,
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
            : "Erro ao verificar pagamento do template.",
      },
      { status: 400 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug);
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    if (!isMercadoPagoConfigured()) {
      return NextResponse.json(
        { error: "Mercado Pago não configurado no servidor." },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      templateId?: string;
    };
    const templateId = String(body.templateId ?? "");
    if (!isValidTemplateId(templateId)) {
      return NextResponse.json(
        { error: "Template inválido." },
        { status: 400 }
      );
    }

    const tpl = getTemplateById(templateId);
    if (tpl.priceCents <= 0) {
      const updated = await grantTenantTemplate(slug, templateId, true);
      return NextResponse.json({
        freeGranted: true,
        ownedTemplateIds: updated.ownedTemplateIds ?? [],
        activeTemplateId: updated.activeTemplateId,
      });
    }

    const pix = await createMercadoPagoTemplatePixPayment({
      slug: tenant.slug,
      tenantName: tenant.name,
      templateId: tpl.id,
      templateName: tpl.name,
      amountCents: tpl.priceCents,
      payerEmail: tenant.mpPayerEmail || user.email || "financeiro@navalhete.app",
      payerName: tenant.ownerName || user.displayName || tenant.name,
    });

    return NextResponse.json({ pix, template: tpl });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao gerar Pix no Mercado Pago.",
      },
      { status: 400 }
    );
  }
}
