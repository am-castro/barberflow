import { NextRequest, NextResponse } from "next/server";
import {
  createAppointment,
  listAppointmentsByPhone,
} from "@/lib/appointments-store";
import { getTenant, isValidTenantSlug } from "@/lib/tenants-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  try {
    const { slug } = await context.params;
    if (!isValidTenantSlug(slug)) {
      return NextResponse.json({ error: "Barbearia inválida." }, { status: 400 });
    }
    const tenant = await getTenant(slug);
    if (!tenant || !tenant.active) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const phone = searchParams.get("phone") ?? "";
    const appointments = await listAppointmentsByPhone(slug, phone);
    return NextResponse.json({ appointments });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao consultar agendamentos.",
      },
      { status: 400 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (!isValidTenantSlug(slug)) {
      return NextResponse.json({ error: "Barbearia inválida." }, { status: 400 });
    }
    const tenant = await getTenant(slug);
    if (!tenant || !tenant.active) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as {
      phone?: string;
      customerName?: string;
      serviceId?: string;
      barberId?: string;
      date?: string;
      startTime?: string;
      notes?: string;
    };

    const appointment = await createAppointment(slug, {
      phone: body.phone ?? "",
      customerName: body.customerName ?? "",
      serviceId: body.serviceId ?? "",
      barberId: body.barberId ?? "",
      date: body.date ?? "",
      startTime: body.startTime ?? "",
      notes: body.notes ?? "",
    });
    return NextResponse.json({ appointment }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao criar agendamento.",
      },
      { status: 400 }
    );
  }
}
