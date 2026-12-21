import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySuperAdminRequest } from "@/lib/admin-auth";
import { saveScheduleSettings } from "@/lib/settings-store";
import { deleteTenant, getTenant, upsertTenant } from "@/lib/tenants-store";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await verifySuperAdminRequest(request);
    const { slug } = await context.params;
    const existing = await getTenant(slug);
    if (!existing) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const tenant = await upsertTenant({
      slug: existing.slug,
      name: body.name ? String(body.name) : existing.name,
      shortName:
        body.shortName !== undefined ? String(body.shortName) : existing.shortName,
      tagline:
        body.tagline !== undefined ? String(body.tagline) : existing.tagline,
      mission:
        body.mission !== undefined ? String(body.mission) : existing.mission,
      address:
        body.address !== undefined ? String(body.address) : existing.address,
      addressShort:
        body.addressShort !== undefined
          ? String(body.addressShort)
          : existing.addressShort,
      mapsUrl:
        body.mapsUrl !== undefined ? String(body.mapsUrl) : existing.mapsUrl,
      logoUrl:
        body.logoUrl !== undefined ? String(body.logoUrl) : existing.logoUrl,
      accentColor:
        body.accentColor !== undefined
          ? String(body.accentColor)
          : existing.accentColor,
      plan: body.plan ?? existing.plan,
      active:
        body.active !== undefined ? Boolean(body.active) : existing.active,
      adminEmails: Array.isArray(body.adminEmails)
        ? body.adminEmails.map((e: unknown) => String(e ?? ""))
        : existing.adminEmails,
      billingDay:
        body.billingDay !== undefined
          ? Number(body.billingDay)
          : existing.billingDay,
      nextDueDate:
        typeof body.nextDueDate === "string"
          ? body.nextDueDate
          : existing.nextDueDate,
      ownedTemplateIds: Array.isArray(body.ownedTemplateIds)
        ? body.ownedTemplateIds
        : existing.ownedTemplateIds,
      activeTemplateId:
        typeof body.activeTemplateId === "string"
          ? body.activeTemplateId
          : existing.activeTemplateId,
    });

    if (typeof body.whatsappPhone === "string" && body.whatsappPhone.trim()) {
      await saveScheduleSettings(tenant.slug, {
        whatsappPhone: body.whatsappPhone,
      });
    }

    return NextResponse.json({ tenant });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error ? error.message : "Erro ao atualizar barbearia.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await verifySuperAdminRequest(request);
    const { slug } = await context.params;
    await deleteTenant(slug);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Erro ao remover barbearia." },
      { status: 400 }
    );
  }
}
