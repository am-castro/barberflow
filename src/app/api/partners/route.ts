import { NextRequest, NextResponse } from "next/server";
import { createReferral, upsertPartner } from "@/lib/partners-store";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "register_partner") {
      if (!body.acceptedContract) {
        return NextResponse.json(
          {
            error:
              "Você precisa ler e aceitar o Termo de Parceria (incluindo a cláusula de reembolso no 1º mês).",
          },
          { status: 400 }
        );
      }
      const partner = await upsertPartner({
        name: String(body.name ?? ""),
        email: String(body.email ?? ""),
        phone: String(body.phone ?? ""),
        pixKey: String(body.pixKey ?? ""),
        contractAcceptedAt: new Date().toISOString(),
      });
      return NextResponse.json({ partner }, { status: 201 });
    }

    if (action === "submit_referral") {
      const referral = await createReferral({
        partnerId:
          typeof body.partnerId === "string" ? body.partnerId : undefined,
        referralCode:
          typeof body.referralCode === "string" ? body.referralCode : undefined,
        barbershopName: String(body.barbershopName ?? ""),
        contactName: String(body.contactName ?? ""),
        contactPhone: String(body.contactPhone ?? ""),
        notes: typeof body.notes === "string" ? body.notes : undefined,
      });
      return NextResponse.json({ referral }, { status: 201 });
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao processar solicitação.",
      },
      { status: 400 }
    );
  }
}
