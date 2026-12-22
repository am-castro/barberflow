import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { getTenant, upsertTenant } from "@/lib/tenants-store";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const existing = await getTenant(slug);
    if (!existing) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      logoUrl?: string;
      accentColor?: string;
      tagline?: string;
      mission?: string;
      address?: string;
      addressShort?: string;
      mapsUrl?: string;
    };

    const nextLogo =
      typeof body.logoUrl === "string" ? body.logoUrl.trim() : existing.logoUrl;
    if (nextLogo.length > 750_000) {
      return NextResponse.json(
        { error: "Imagem da logo muito grande. Tente uma imagem menor." },
        { status: 400 }
      );
    }

    const updated = await upsertTenant({
      slug: existing.slug,
      name: existing.name,
      shortName: existing.shortName,
      tagline:
        typeof body.tagline === "string" ? body.tagline : existing.tagline,
      mission:
        typeof body.mission === "string" ? body.mission : existing.mission,
      address:
        typeof body.address === "string" ? body.address : existing.address,
      addressShort:
        typeof body.addressShort === "string"
          ? body.addressShort
          : existing.addressShort,
      mapsUrl:
        typeof body.mapsUrl === "string" ? body.mapsUrl : existing.mapsUrl,
      logoUrl: nextLogo,
      accentColor:
        typeof body.accentColor === "string" &&
        /^#[0-9A-Fa-f]{6}$/.test(body.accentColor.trim())
          ? body.accentColor.trim().toUpperCase()
          : existing.accentColor,
      plan: existing.plan,
      active: existing.active,
      adminEmails: existing.adminEmails,
    });

    return NextResponse.json({ tenant: updated });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao atualizar identidade da barbearia.",
      },
      { status: 400 }
    );
  }
}
