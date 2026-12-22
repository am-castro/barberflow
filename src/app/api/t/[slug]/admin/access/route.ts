import { NextRequest, NextResponse } from "next/server";
import { SAAS_INFO } from "@/config/barbershop";
import {
  AdminAuthError,
  SUPER_ADMIN_EMAILS,
  verifyTenantAdminRequest,
} from "@/lib/admin-auth";
import { evaluateTenantBilling } from "@/lib/billing";
import { getTenant, updateTenantAdminEmails } from "@/lib/tenants-store";

const DEMO_FICTITIOUS_ADMINS = [
  "gerente@barbeariaprime.demo",
  "barbeiro@barbeariaprime.demo",
];
const DEMO_FICTITIOUS_OWNERS = ["proprietario@barbeariaprime.demo"];

export async function GET(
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

    const billing = evaluateTenantBilling(tenant);

    // Na barbearia demonstração (pública), nunca expor e-mails ou dados reais
    if (slug === SAAS_INFO.demoSlug) {
      const sanitizedDemoTenant = {
        ...tenant,
        adminEmails: DEMO_FICTITIOUS_ADMINS,
        ownerName: "Carlos Eduardo (Demo)",
        documentId: "00.000.000/0001-00",
        paymentHistory: [],
        mpPreapprovalId: undefined,
        mpPreapprovalStatus: undefined,
      };
      return NextResponse.json({
        user,
        tenant: sanitizedDemoTenant,
        billing,
        admins: DEMO_FICTITIOUS_ADMINS,
        superAdmins: DEMO_FICTITIOUS_OWNERS,
      });
    }

    return NextResponse.json({
      user,
      tenant,
      billing,
      admins: tenant.adminEmails,
      superAdmins: user.isSuperAdmin ? SUPER_ADMIN_EMAILS : [],
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao verificar acesso." },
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
    await verifyTenantAdminRequest(request, slug);
    const body = (await request.json()) as { emails?: string[] };
    const tenant = await updateTenantAdminEmails(
      slug,
      Array.isArray(body.emails) ? body.emails : []
    );
    return NextResponse.json({
      admins: tenant.adminEmails,
      superAdmins: SUPER_ADMIN_EMAILS,
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao salvar acessos." },
      { status: 400 }
    );
  }
}
