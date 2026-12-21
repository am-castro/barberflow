import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  getScheduleSettings,
  saveScheduleSettings,
} from "@/lib/settings-store";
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
    const settings = await getScheduleSettings(slug);
    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json(
      { error: "Erro ao buscar configurações." },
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
    const settings = await saveScheduleSettings(slug, {
      openingHours: body.openingHours,
      slotIntervalMinutes: body.slotIntervalMinutes,
      blockedDates: body.blockedDates,
      dateOverrides:
        body.dateOverrides && typeof body.dateOverrides === "object"
          ? body.dateOverrides
          : undefined,
      whatsappPhone:
        typeof body.whatsappPhone === "string" ? body.whatsappPhone : undefined,
      bookingMode:
        body.bookingMode === "direct_confirm" ||
        body.bookingMode === "whatsapp_manual"
          ? body.bookingMode
          : undefined,
      inactiveAlertMonths:
        body.inactiveAlertMonths !== undefined
          ? Number(body.inactiveAlertMonths)
          : undefined,
      messageTemplates:
        body.messageTemplates && typeof body.messageTemplates === "object"
          ? body.messageTemplates
          : undefined,
      paymentMethods: Array.isArray(body.paymentMethods)
        ? body.paymentMethods
        : undefined,
    });
    return NextResponse.json({ settings });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error ? error.message : "Erro ao salvar configurações.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
