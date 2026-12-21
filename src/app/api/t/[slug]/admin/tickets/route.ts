import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { getTenant } from "@/lib/tenants-store";
import {
  addTicketMessage,
  createTicket,
  listTicketsForTenant,
  markTicketRead,
  updateTicketStatus,
} from "@/lib/tickets-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  void searchParams;
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug, { allowWhenLocked: true });
    const tickets = await listTicketsForTenant(slug);
    return NextResponse.json({ tickets });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao carregar tickets." },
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
    const auth = await verifyTenantAdminRequest(request, slug, {
      allowWhenLocked: true,
    });
    const tenant = await getTenant(slug);
    const barbershopName = tenant?.name ?? slug;
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "create");

    if (action === "create") {
      const ticket = await createTicket({
        slug,
        barbershopName,
        openedByEmail: auth.email || "demo@navalhete.app",
        subject: String(body.subject ?? ""),
        text: String(body.text ?? ""),
        imageBase64:
          typeof body.imageBase64 === "string" ? body.imageBase64 : undefined,
      });
      return NextResponse.json({ ticket }, { status: 201 });
    }

    if (action === "reply") {
      const ticket = await addTicketMessage({
        ticketId: String(body.ticketId ?? ""),
        senderRole: "tenant",
        senderName: barbershopName,
        senderEmail: auth.email || "demo@navalhete.app",
        text: String(body.text ?? ""),
        imageBase64:
          typeof body.imageBase64 === "string" ? body.imageBase64 : undefined,
        tenantSlugCheck: slug,
      });
      return NextResponse.json({ ticket });
    }

    if (action === "mark_read") {
      const ticket = await markTicketRead(
        String(body.ticketId ?? ""),
        "tenant",
        slug
      );
      return NextResponse.json({ ticket });
    }

    if (action === "close") {
      const ticket = await updateTicketStatus(
        String(body.ticketId ?? ""),
        "closed",
        slug
      );
      return NextResponse.json({ ticket });
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao processar ticket." },
      { status: 400 }
    );
  }
}
