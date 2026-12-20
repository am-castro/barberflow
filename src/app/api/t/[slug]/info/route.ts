import { NextRequest, NextResponse } from "next/server";
import { SAAS_INFO } from "@/config/barbershop";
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

    // Nunca expõe adminEmails na rota pública!
    const { adminEmails: _hidden, ...publicTenant } = tenant;
    void _hidden;
    return NextResponse.json({ tenant: publicTenant });
  } catch {
    return NextResponse.json(
      { error: "Erro ao carregar barbearia." },
      { status: 500 }
    );
  }
}
