import { NextRequest, NextResponse } from "next/server";
import { SAAS_INFO } from "@/config/barbershop";
import {
  createAppointment,
  listAppointmentsByPhone,
} from "@/lib/appointments-store";
import { getCatalog } from "@/lib/catalog-store";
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
      serviceIds?: string[];
      barberId?: string;
      date?: string;
      startTime?: string;
      notes?: string;
    };

    // Barbearia modelo (demo): simula o agendamento sem gravar dados de visitantes no Firestore
    if (slug === SAAS_INFO.demoSlug) {
      const catalog = await getCatalog(slug);
      const service =
        catalog.services.find((s) => s.id === body.serviceId) ??
        catalog.services[0];
      const barber =
        catalog.barbers.find((b) => b.id === body.barberId) ??
        catalog.barbers[0];
      const startTime = String(body.startTime || "14:00");
      const [h, m] = startTime.split(":").map(Number);
      const dur = service?.durationMinutes ?? 30;
      const totalMins = (h || 14) * 60 + (m || 0) + dur;
      const endTime = `${String(Math.floor(totalMins / 60)).padStart(2, "0")}:${String(
        totalMins % 60
      ).padStart(2, "0")}`;

      const simulated = {
        id: `demo-${Date.now()}`,
        phone: String(body.phone || "00900000000").replace(/\D/g, ""),
        customerName: (body.customerName || "Cliente Demo").trim().slice(0, 60),
        serviceId: service?.id ?? "corte",
        serviceName: service?.name ?? "Corte Degradê",
        priceCents: service?.priceCents ?? 4500,
        durationMinutes: dur,
        barberId: barber?.id ?? "barbeiro-1",
        barberName: barber?.name ?? "Barbeiro Modelo",
        date: String(body.date || new Date().toISOString().slice(0, 10)),
        startTime,
        endTime,
        notes: "",
        status: "pending" as const,
        paid: false,
        createdAt: new Date().toISOString(),
      };
      return NextResponse.json(
        { appointment: simulated, demoSimulated: true },
        { status: 201 }
      );
    }

    const appointment = await createAppointment(slug, {
      phone: body.phone ?? "",
      customerName: body.customerName ?? "",
      serviceId: body.serviceId ?? "",
      serviceIds: Array.isArray(body.serviceIds) ? body.serviceIds : undefined,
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
