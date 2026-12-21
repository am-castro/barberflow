import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySuperAdminRequest } from "@/lib/admin-auth";
import { grantTenantTemplate } from "@/lib/tenants-store";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await verifySuperAdminRequest(request);
    const { slug } = await context.params;
    const body = (await request.json()) as {
      templateId?: string;
      activateNow?: boolean;
    };

    const tenant = await grantTenantTemplate(
      slug,
      String(body.templateId ?? ""),
      Boolean(body.activateNow)
    );
    return NextResponse.json({ tenant });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao liberar template.",
      },
      { status: 400 }
    );
  }
}
