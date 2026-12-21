import { NextRequest, NextResponse } from "next/server";
import { SAAS_INFO } from "@/config/barbershop";
import { cancelAppointment } from "@/lib/appointments-store";
import { getTenant, isValidTenantSlug } from "@/lib/tenants-store";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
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

    if (slug === SAAS_INFO.demoSlug) {
      return NextResponse.json(
        {
          error:
            "Modo Demonstração (dados simulados): alterações não são gravadas na barbearia modelo.",
        },
        { status: 403 }
      );
    }

    const body = (await request.json()) as { phone?: string };
    const appointment = await cancelAppointment(slug, id, body.phone ?? "");
    return NextResponse.json({ appointment });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao cancelar agendamento.",
      },
      { status: 400 }
    );
  }
}
