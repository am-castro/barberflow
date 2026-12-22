import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyFirebaseUser } from "@/lib/admin-auth";
import { evaluateTenantBilling } from "@/lib/billing";
import {
  listPartners,
  listReferrals,
  upsertPartner,
  type PartnerRecord,
} from "@/lib/partners-store";
import { listTenants } from "@/lib/tenants-store";

export interface PartnerLiveReferralItem {
  id: string;
  barbershopName: string;
  slug?: string;
  createdAt: string;
  status:
    | "trial"
    | "expired_unpaid"
    | "paid_pending_commission"
    | "commission_paid"
    | "cancelled_debt";
  statusLabel: string;
  statusDetail: string;
  trialDaysLeft?: number;
  trialEndsAt?: string;
  commissionCents: number;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  void searchParams;

  try {
    const user = await verifyFirebaseUser(request);
    const [partners, referrals, tenants] = await Promise.all([
      listPartners(),
      listReferrals(),
      listTenants(),
    ]);

    const partner: PartnerRecord | null =
      partners.find(
        (p) => p.email.trim().toLowerCase() === user.email.toLowerCase()
      ) ?? null;

    if (!partner) {
      return NextResponse.json({
        user,
        partner: null,
        items: [],
        summary: {
          totalReferred: 0,
          inTrial: 0,
          expiredInvalid: 0,
          paidCount: 0,
          pendingCommissionCents: 0,
          paidCommissionCents: 0,
          debtCents: 0,
          netAvailableCents: 0,
        },
      });
    }

    const code = partner.referralCode.toUpperCase();
    const myReferrals = referrals.filter(
      (r) =>
        r.partnerId === partner.id ||
        r.referralCode.toUpperCase() === code
    );
    const myTenants = tenants.filter(
      (t) => (t.referredByPartnerCode ?? "").toUpperCase() === code
    );

    const items: PartnerLiveReferralItem[] = [];
    const matchedReferralIds = new Set<string>();

    // 1. Barbearias reais vinculadas ao código do parceiro (status em tempo real!)
    for (const t of myTenants) {
      const billing = evaluateTenantBilling(t);
      const linkedRef = myReferrals.find(
        (r) =>
          r.notes.includes(`/${t.slug}`) ||
          r.barbershopName.trim().toLowerCase() === t.name.trim().toLowerCase()
      );
      if (linkedRef) matchedReferralIds.add(linkedRef.id);

      const firstPaidPayment = (t.paymentHistory ?? [])
        .filter((p) => p.amountCents > 0)
        .sort((a, b) => a.paidAt.localeCompare(b.paidAt))[0];

      if (linkedRef?.status === "refunded") {
        items.push({
          id: `tenant-${t.slug}`,
          barbershopName: t.name,
          slug: t.slug,
          createdAt: t.createdAt,
          status: "cancelled_debt",
          statusLabel: "Cancelado / Estornado",
          statusDetail:
            "Venda cancelada/estornada — valor entra como saldo negativo para compensar na próxima indicação.",
          commissionCents: -(linkedRef.firstMonthValueCents || firstPaidPayment?.amountCents || 0),
        });
      } else if (linkedRef?.status === "paid") {
        items.push({
          id: `tenant-${t.slug}`,
          barbershopName: t.name,
          slug: t.slug,
          createdAt: t.createdAt,
          status: "commission_paid",
          statusLabel: "Comissão Paga no Pix",
          statusDetail: "1º pagamento confirmado e comissão já repassada no seu Pix.",
          commissionCents: linkedRef.firstMonthValueCents || firstPaidPayment?.amountCents || 0,
        });
      } else if (billing.hasPaidBefore && firstPaidPayment) {
        items.push({
          id: `tenant-${t.slug}`,
          barbershopName: t.name,
          slug: t.slug,
          createdAt: t.createdAt,
          status: "paid_pending_commission",
          statusLabel: "Cliente Pagou • Pix Liberado",
          statusDetail:
            "1º pagamento confirmado! Comissão do 1º mês liberada para repasse no seu Pix.",
          commissionCents:
            linkedRef?.firstMonthValueCents || firstPaidPayment.amountCents,
        });
      } else if (billing.isInTrial) {
        items.push({
          id: `tenant-${t.slug}`,
          barbershopName: t.name,
          slug: t.slug,
          createdAt: t.createdAt,
          status: "trial",
          statusLabel: `Em Teste Grátis (${billing.trialDaysLeft}d)`,
          statusDetail: `Ainda no período gratuito de 30 dias (até ${billing.trialEndsAt
            .split("-")
            .reverse()
            .join("/")}). Quando pagar a 1ª mensalidade, você ganha a comissão.`,
          trialDaysLeft: billing.trialDaysLeft,
          trialEndsAt: billing.trialEndsAt,
          commissionCents: 0,
        });
      } else {
        items.push({
          id: `tenant-${t.slug}`,
          barbershopName: t.name,
          slug: t.slug,
          createdAt: t.createdAt,
          status: "expired_unpaid",
          statusLabel: "Teste Expirado (Inválido)",
          statusDetail:
            "O período de 30 dias expirou sem pagamento — indicação inválida no momento. Se o cliente pagar no futuro, ela voltará a valer o seu Pix!",
          trialDaysLeft: 0,
          trialEndsAt: billing.trialEndsAt,
          commissionCents: 0,
        });
      }
    }

    // 2. Indicações manuais que ainda não viraram tenant cadastrado
    for (const r of myReferrals) {
      if (matchedReferralIds.has(r.id)) continue;
      if (r.status === "refunded") {
        items.push({
          id: r.id,
          barbershopName: r.barbershopName,
          createdAt: r.createdAt,
          status: "cancelled_debt",
          statusLabel: "Cancelado / Estornado",
          statusDetail:
            "Venda cancelada/estornada — valor descontado do saldo e compensado na próxima indicação.",
          commissionCents: -(r.firstMonthValueCents || 0),
        });
      } else if (r.status === "paid") {
        items.push({
          id: r.id,
          barbershopName: r.barbershopName,
          createdAt: r.createdAt,
          status: "commission_paid",
          statusLabel: "Comissão Paga no Pix",
          statusDetail: "Comissão repassada na sua chave Pix.",
          commissionCents: r.firstMonthValueCents || 0,
        });
      } else if (r.status === "closed") {
        items.push({
          id: r.id,
          barbershopName: r.barbershopName,
          createdAt: r.createdAt,
          status: "paid_pending_commission",
          statusLabel: "Cliente Pagou • Pix Liberado",
          statusDetail: "Venda fechada! Aguardando repasse para a sua chave Pix.",
          commissionCents: r.firstMonthValueCents || 0,
        });
      } else {
        items.push({
          id: r.id,
          barbershopName: r.barbershopName,
          createdAt: r.createdAt,
          status: "trial",
          statusLabel: "Indicação Registrada",
          statusDetail: "Aguardando cadastro/pagamento da barbearia indicada.",
          commissionCents: 0,
        });
      }
    }

    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    let pendingCommissionCents = 0;
    let paidCommissionCents = 0;
    let debtCents = 0;

    for (const it of items) {
      if (it.status === "paid_pending_commission") {
        pendingCommissionCents += Math.max(0, it.commissionCents);
      } else if (it.status === "commission_paid") {
        paidCommissionCents += Math.max(0, it.commissionCents);
      } else if (it.status === "cancelled_debt") {
        debtCents += Math.abs(it.commissionCents);
      }
    }

    // Saldo líquido disponível (pode ficar negativo se houver dívida de cancelamento maior que o pendente!)
    const netAvailableCents = pendingCommissionCents - debtCents;

    return NextResponse.json({
      user,
      partner,
      items,
      summary: {
        totalReferred: items.length,
        inTrial: items.filter((i) => i.status === "trial").length,
        expiredInvalid: items.filter((i) => i.status === "expired_unpaid")
          .length,
        paidCount: items.filter(
          (i) =>
            i.status === "paid_pending_commission" ||
            i.status === "commission_paid"
        ).length,
        pendingCommissionCents,
        paidCommissionCents,
        debtCents,
        netAvailableCents,
      },
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao carregar painel do parceiro." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await verifyFirebaseUser(request);
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      pixKey?: string;
      acceptedContract?: boolean;
    };

    if (!body.acceptedContract) {
      return NextResponse.json(
        { error: "É obrigatório aceitar o Termo de Parceria." },
        { status: 400 }
      );
    }

    const partner = await upsertPartner({
      name: String(body.name || user.displayName || "").trim(),
      email: user.email,
      phone: String(body.phone ?? ""),
      pixKey: String(body.pixKey ?? ""),
      contractAcceptedAt: new Date().toISOString(),
    });

    return NextResponse.json({ partner }, { status: 201 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao ativar cadastro de parceiro.",
      },
      { status: 400 }
    );
  }
}
