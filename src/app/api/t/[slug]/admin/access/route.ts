import { NextRequest, NextResponse } from "next/server";
import {
  AdminAuthError,
  SUPER_ADMIN_EMAILS,
  verifyTenantAdminRequest,
} from "@/lib/admin-auth";
import { evaluateTenantBilling } from "@/lib/billing";
import { getTenant, updateTenantAdminEmails } from "@/lib/tenants-store";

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

    return NextResponse.json({
      user,
      tenant,
      billing,
      admins: tenant.adminEmails,
      superAdmins: SUPER_ADMIN_EMAILS,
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
