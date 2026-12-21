import { NextRequest, NextResponse } from "next/server";
import { SAAS_INFO } from "@/config/barbershop";
import { evaluateTenantBilling } from "@/lib/billing";
import { ensureDemoTenantSeeded } from "@/lib/demo-seed";
import { getTenant } from "@/lib/tenants-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (slug === SAAS_INFO.demoSlug) {
      await ensureDemoTenantSeeded();
    }
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const billing = evaluateTenantBilling(tenant);
    if (billing.locked) {
      return NextResponse.json(
        {
          inactive: true,
          billingLocked: true,
          error:
            "Este site está temporariamente inativo no momento. O responsável pelo estabelecimento já foi notificado para regularizar o acesso.",
        },
        { status: 403 }
      );
    }

    // Nunca expõe adminEmails nem paymentHistory na rota pública!
    const {
      adminEmails: _hiddenEmails,
      paymentHistory: _hiddenPayments,
      ...publicTenant
    } = tenant;
    void _hiddenEmails;
    void _hiddenPayments;
    return NextResponse.json({ tenant: publicTenant });
  } catch {
    return NextResponse.json(
      { error: "Erro ao carregar barbearia." },
      { status: 500 }
    );
  }
}
