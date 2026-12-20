import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySuperAdminRequest } from "@/lib/admin-auth";
import { ensureDemoTenantSeeded } from "@/lib/demo-seed";
import { saveScheduleSettings } from "@/lib/settings-store";
import { listTenants, upsertTenant } from "@/lib/tenants-store";

export async function GET(request: NextRequest) {
  try {
    const user = await verifySuperAdminRequest(request);
    await ensureDemoTenantSeeded();
    const tenants = await listTenants();
    return NextResponse.json({ user, tenants });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Erro ao listar barbearias." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await verifySuperAdminRequest(request);
    const body = await request.json();
    const tenant = await upsertTenant({
      slug: String(body.slug ?? ""),
      name: String(body.name ?? ""),
      shortName: body.shortName ? String(body.shortName) : undefined,
      tagline: body.tagline ? String(body.tagline) : undefined,
      mission: body.mission ? String(body.mission) : undefined,
      address: body.address ? String(body.address) : undefined,
      addressShort: body.addressShort ? String(body.addressShort) : undefined,
      mapsUrl: body.mapsUrl ? String(body.mapsUrl) : undefined,
      logoUrl: typeof body.logoUrl === "string" ? body.logoUrl : undefined,
      accentColor: body.accentColor ? String(body.accentColor) : undefined,
      plan: body.plan,
      active: body.active !== undefined ? Boolean(body.active) : true,
      adminEmails: Array.isArray(body.adminEmails)
        ? body.adminEmails.map((e: unknown) => String(e ?? ""))
        : undefined,
    });

    if (typeof body.whatsappPhone === "string" && body.whatsappPhone.trim()) {
      await saveScheduleSettings(tenant.slug, {
        whatsappPhone: body.whatsappPhone,
      });
    }

    return NextResponse.json({ tenant }, { status: 201 });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error ? error.message : "Erro ao salvar barbearia.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
