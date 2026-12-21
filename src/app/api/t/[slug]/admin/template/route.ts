import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { setTenantActiveTemplate } from "@/lib/tenants-store";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const body = (await request.json()) as { templateId?: string };
    const tenant = await setTenantActiveTemplate(
      slug,
      String(body.templateId ?? "")
    );
    return NextResponse.json({
      activeTemplateId: tenant.activeTemplateId,
      ownedTemplateIds: tenant.ownedTemplateIds,
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao ativar template.",
      },
      { status: 400 }
    );
  }
}
