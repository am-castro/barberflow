import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  adminDeleteAppointment,
  adminUpdateAppointment,
  type AdminUpdateAppointmentInput,
} from "@/lib/appointments-store";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const body = (await request.json()) as AdminUpdateAppointmentInput;
    const appointment = await adminUpdateAppointment(slug, id, body);
    return NextResponse.json({ appointment });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao atualizar agendamento.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    await adminDeleteAppointment(slug, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao excluir agendamento.",
      },
      { status: 400 }
    );
  }
}
