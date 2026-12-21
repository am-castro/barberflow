import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySuperAdminRequest } from "@/lib/admin-auth";
import {
  createReferral,
  deletePartner,
  deleteReferral,
  getPartnersSnapshot,
  updateReferralStatus,
  upsertPartner,
  type ReferralStatus,
} from "@/lib/partners-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  void searchParams;
  try {
    await verifySuperAdminRequest(request);
    const snapshot = await getPartnersSnapshot();
    return NextResponse.json(snapshot);
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao carregar parceiros." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await verifySuperAdminRequest(request);
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "upsert_partner") {
      const partner = await upsertPartner({
        id: typeof body.id === "string" ? body.id : undefined,
        name: String(body.name ?? ""),
        email: String(body.email ?? ""),
        phone: String(body.phone ?? ""),
        pixKey: String(body.pixKey ?? ""),
        referralCode:
          typeof body.referralCode === "string" ? body.referralCode : undefined,
        active: body.active !== undefined ? Boolean(body.active) : true,
      });
      return NextResponse.json({ partner }, { status: 201 });
    }

    if (action === "create_referral") {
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

    if (action === "update_referral") {
      const status = String(body.status ?? "pending") as ReferralStatus;
      if (
        status !== "pending" &&
        status !== "closed" &&
        status !== "paid" &&
        status !== "refunded"
      ) {
        return NextResponse.json(
          { error: "Status inválido." },
          { status: 400 }
        );
      }
      const referral = await updateReferralStatus({
        id: String(body.id ?? ""),
        status,
        firstMonthValueCents:
          body.firstMonthValueCents !== undefined
            ? Number(body.firstMonthValueCents)
            : undefined,
        notes: typeof body.notes === "string" ? body.notes : undefined,
      });
      return NextResponse.json({ referral });
    }

    return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao processar ação." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  try {
    await verifySuperAdminRequest(request);
    const type = searchParams.get("type") ?? "";
    const id = searchParams.get("id") ?? "";
    if (!id) {
      return NextResponse.json({ error: "ID não informado." }, { status: 400 });
    }
    if (type === "partner") {
      await deletePartner(id);
    } else if (type === "referral") {
      await deleteReferral(id);
    } else {
      return NextResponse.json({ error: "Tipo inválido." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao excluir." },
      { status: 400 }
    );
  }
}
