import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  adminCreateAppointment,
  listAllAppointments,
} from "@/lib/appointments-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const date = searchParams.get("date") ?? undefined;
    const appointments = await listAllAppointments(slug, date);
    return NextResponse.json({ appointments });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao listar agendamentos.",
      },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const body = (await request.json()) as {
      phone?: string;
      customerName?: string;
      serviceId?: string;
      serviceIds?: string[];
      barberId?: string;
      date?: string;
      startTime?: string;
      endTime?: string;
      durationMinutes?: number;
      notes?: string;
      origin?: "scheduled" | "walkin";
      paid?: boolean;
      paymentMethodId?: string;
      paymentMethodName?: string;
      feePercent?: number;
    };

    const appointment = await adminCreateAppointment(slug, {
      phone: body.phone ?? "",
      customerName: body.customerName ?? "",
      serviceId: body.serviceId ?? "",
      serviceIds: Array.isArray(body.serviceIds) ? body.serviceIds : undefined,
      barberId: body.barberId ?? "",
      date: body.date ?? "",
      startTime: body.startTime ?? "",
      endTime: body.endTime,
      durationMinutes: body.durationMinutes,
      notes: body.notes ?? "",
      origin: body.origin === "walkin" ? "walkin" : "scheduled",
      paid: body.paid !== undefined ? Boolean(body.paid) : undefined,
      paymentMethodId: body.paymentMethodId,
      paymentMethodName: body.paymentMethodName,
      feePercent: body.feePercent,
    });
    return NextResponse.json({ appointment }, { status: 201 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao criar agendamento.",
      },
      { status: 400 }
    );
  }
}
