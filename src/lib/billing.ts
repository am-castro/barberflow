import { SAAS_INFO } from "@/config/barbershop";
import { getFortalezaNow } from "@/lib/schedule";
import type { TenantRecord } from "@/lib/tenants-store";

export const TRIAL_DAYS = 30;
export const REFUND_WINDOW_DAYS = 30;

export type BillingAccessStatus =
  | "demo"
  | "trial"
  | "active"
  | "past_due"
  | "suspended";

export interface TenantBillingSummary {
  status: BillingAccessStatus;
  locked: boolean;
  lockReason: "none" | "manual_suspended" | "trial_expired" | "subscription_overdue";
  trialEndsAt: string; // YYYY-MM-DD
  trialDaysLeft: number;
  isInTrial: boolean;
  nextDueDate: string | null; // YYYY-MM-DD
  daysUntilDue: number | null;
  hasPaidBefore: boolean;
  firstPaidAt: string | null;
  canRequestRefund: boolean;
  refundDeadline: string | null; // YYYY-MM-DD
  refundStatus: "none" | "requested" | "refunded";
  hasRecurringSubscription: boolean;
  mpPreapprovalStatus: string | null;
}

export function addDaysIso(isoDate: string, days: number): string {
  const clean = isoDate.slice(0, 10);
  const base = new Date(`${clean}T12:00:00Z`);
  if (Number.isNaN(base.getTime())) {
    const now = new Date();
    now.setUTCDate(now.getUTCDate() + days);
    return now.toISOString().slice(0, 10);
  }
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso.slice(0, 10)}T12:00:00Z`).getTime();
  const b = new Date(`${toIso.slice(0, 10)}T12:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function evaluateTenantBilling(
  tenant: TenantRecord,
  todayOverride?: string
): TenantBillingSummary {
  const todayIso = todayOverride ?? getFortalezaNow().dateStr;
  const createdDate = (tenant.createdAt || new Date().toISOString()).slice(0, 10);
  const trialEndsAt =
    tenant.trialEndsAt && /^\d{4}-\d{2}-\d{2}$/.test(tenant.trialEndsAt)
      ? tenant.trialEndsAt
      : addDaysIso(createdDate, TRIAL_DAYS);

  const history = tenant.paymentHistory ?? [];
  const validPayments = history.filter((p) => p.amountCents > 0);
  const hasPaidBefore = validPayments.length > 0;
  const firstPaidAt = hasPaidBefore
    ? validPayments
        .map((p) => p.paidAt)
        .sort((a, b) => a.localeCompare(b))[0] ?? null
    : null;

  const refundDeadline = firstPaidAt ? addDaysIso(firstPaidAt, REFUND_WINDOW_DAYS) : null;
  const refundStatus = tenant.refundStatus ?? "none";
  const canRequestRefund =
    hasPaidBefore &&
    Boolean(refundDeadline && todayIso <= refundDeadline) &&
    refundStatus === "none";

  const hasRecurringSubscription = tenant.mpPreapprovalStatus === "authorized";
  const mpPreapprovalStatus = tenant.mpPreapprovalStatus ?? null;

  // Barbearia modelo (demo) nunca trava por cobrança
  if (tenant.slug === SAAS_INFO.demoSlug) {
    return {
      status: "demo",
      locked: !tenant.active,
      lockReason: tenant.active ? "none" : "manual_suspended",
      trialEndsAt,
      trialDaysLeft: TRIAL_DAYS,
      isInTrial: false,
      nextDueDate: null,
      daysUntilDue: null,
      hasPaidBefore,
      firstPaidAt,
      canRequestRefund: false,
      refundDeadline: null,
      refundStatus,
      hasRecurringSubscription: false,
      mpPreapprovalStatus: null,
    };
  }

  // Se o Master desativou manualmente e não há vencimento em aberto
  if (!tenant.active) {
    const due = tenant.nextDueDate ?? trialEndsAt;
    const isOverdue = todayIso > due;
    return {
      status: isOverdue ? "past_due" : "suspended",
      locked: true,
      lockReason: isOverdue
        ? hasPaidBefore
          ? "subscription_overdue"
          : "trial_expired"
        : "manual_suspended",
      trialEndsAt,
      trialDaysLeft: Math.max(0, diffDaysIso(todayIso, trialEndsAt)),
      isInTrial: false,
      nextDueDate: tenant.nextDueDate ?? trialEndsAt,
      daysUntilDue: diffDaysIso(todayIso, due),
      hasPaidBefore,
      firstPaidAt,
      canRequestRefund,
      refundDeadline,
      refundStatus,
      hasRecurringSubscription,
      mpPreapprovalStatus,
    };
  }

  // Sem pagamentos ainda → período de licença de teste de 30 dias
  if (!hasPaidBefore) {
    const effectiveTrialEnd =
      tenant.nextDueDate && tenant.nextDueDate > trialEndsAt
        ? tenant.nextDueDate
        : trialEndsAt;
    const trialDaysLeft = diffDaysIso(todayIso, effectiveTrialEnd);

    if (trialDaysLeft >= 0) {
      return {
        status: "trial",
        locked: false,
        lockReason: "none",
        trialEndsAt: effectiveTrialEnd,
        trialDaysLeft,
        isInTrial: true,
        nextDueDate: effectiveTrialEnd,
        daysUntilDue: trialDaysLeft,
        hasPaidBefore: false,
        firstPaidAt: null,
        canRequestRefund: false,
        refundDeadline: null,
        refundStatus,
        hasRecurringSubscription,
        mpPreapprovalStatus,
      };
    }

    // Licença de teste de 30 dias venceu e ainda não pagou → bloqueio automático!
    return {
      status: "past_due",
      locked: true,
      lockReason: "trial_expired",
      trialEndsAt: effectiveTrialEnd,
      trialDaysLeft: 0,
      isInTrial: false,
      nextDueDate: effectiveTrialEnd,
      daysUntilDue: trialDaysLeft,
      hasPaidBefore: false,
      firstPaidAt: null,
      canRequestRefund: false,
      refundDeadline: null,
      refundStatus,
      hasRecurringSubscription,
      mpPreapprovalStatus,
    };
  }

  // Já possui pagamento(s): verifica próximo vencimento
  const nextDueDate = tenant.nextDueDate ?? addDaysIso(todayIso, 30);
  const daysUntilDue = diffDaysIso(todayIso, nextDueDate);

  if (daysUntilDue < 0) {
    // Recorrência / mensalidade vencida → bloqueia sistema até regularizar
    return {
      status: "past_due",
      locked: true,
      lockReason: "subscription_overdue",
      trialEndsAt,
      trialDaysLeft: 0,
      isInTrial: false,
      nextDueDate,
      daysUntilDue,
      hasPaidBefore: true,
      firstPaidAt,
      canRequestRefund,
      refundDeadline,
      refundStatus,
      hasRecurringSubscription,
      mpPreapprovalStatus,
    };
  }

  return {
    status: "active",
    locked: false,
    lockReason: "none",
    trialEndsAt,
    trialDaysLeft: 0,
    isInTrial: false,
    nextDueDate,
    daysUntilDue,
    hasPaidBefore: true,
    firstPaidAt,
    canRequestRefund,
    refundDeadline,
    refundStatus,
    hasRecurringSubscription,
    mpPreapprovalStatus,
  };
}
