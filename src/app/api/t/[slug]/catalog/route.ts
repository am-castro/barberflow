import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { getCatalog, saveCatalog } from "@/lib/catalog-store";
import { getTenant } from "@/lib/tenants-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const tenant = await getTenant(slug);
    if (!tenant || !tenant.active) {
      return NextResponse.json(
        { error: "Estabelecimento inativo." },
        { status: 403 }
      );
    }
    const catalog = await getCatalog(slug);
    return NextResponse.json(catalog);
  } catch {
    return NextResponse.json(
      { error: "Erro ao carregar catálogo." },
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
    const body = await request.json();
    const catalog = await saveCatalog(slug, {
      services: body.services,
      barbers: body.barbers,
    });
    return NextResponse.json(catalog);
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error ? error.message : "Erro ao salvar catálogo.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
