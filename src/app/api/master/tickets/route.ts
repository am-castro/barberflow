import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySuperAdminRequest } from "@/lib/admin-auth";
import {
  addTicketMessage,
  deleteTicket,
  listAllTickets,
  markTicketRead,
  updateTicketStatus,
  type TicketStatus,
} from "@/lib/tickets-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  void searchParams;
  try {
    await verifySuperAdminRequest(request);
    const tickets = await listAllTickets();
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

export async function POST(request: NextRequest) {
  try {
    const user = await verifySuperAdminRequest(request);
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "reply") {
      const ticket = await addTicketMessage({
        ticketId: String(body.ticketId ?? ""),
        senderRole: "master",
        senderName: "Suporte Navalhete",
        senderEmail: user.email,
        text: String(body.text ?? ""),
        imageBase64:
          typeof body.imageBase64 === "string" ? body.imageBase64 : undefined,
      });
      return NextResponse.json({ ticket });
    }

    if (action === "status") {
      const st = String(body.status ?? "open") as TicketStatus;
      if (st !== "open" && st !== "answered" && st !== "closed") {
        return NextResponse.json({ error: "Status inválido." }, { status: 400 });
      }
      const ticket = await updateTicketStatus(String(body.ticketId ?? ""), st);
      return NextResponse.json({ ticket });
    }

    if (action === "mark_read") {
      const ticket = await markTicketRead(
        String(body.ticketId ?? ""),
        "master"
      );
      return NextResponse.json({ ticket });
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao atualizar ticket." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  try {
    await verifySuperAdminRequest(request);
    const id = searchParams.get("id") ?? "";
    if (!id) {
      return NextResponse.json({ error: "ID não informado." }, { status: 400 });
    }
    await deleteTicket(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao excluir ticket." },
      { status: 400 }
    );
  }
}
