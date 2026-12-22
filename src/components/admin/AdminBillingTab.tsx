"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  Loader2,
  Lock,
  MessageCircle,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  formatPriceBRL,
  SAAS_INFO,
  SAAS_PLANS,
} from "@/config/barbershop";
import type { TenantBillingSummary } from "@/lib/billing";
import { buildClientContractClauses } from "@/lib/contracts";
import type { TenantPaymentRecord, TenantPlan } from "@/lib/tenants-store";

interface AdminBillingTabProps {
  slug: string;
  barbershopName: string;
  userEmail?: string;
  getAuthHeaders: () => Promise<Record<string, string>>;
  onBillingUpdated: () => Promise<void> | void;
}

interface BillingResponse {
  billing: TenantBillingSummary;
  mpConfigured: boolean;
  paymentCheckedStatus: string | null;
  tenant: {
    slug: string;
    name: string;
    ownerName?: string | null;
    documentId?: string | null;
    plan: TenantPlan;
    active: boolean;
    trialEndsAt?: string;
    nextDueDate?: string;
    paymentHistory: TenantPaymentRecord[];
    mpPreapprovalId: string | null;
    mpPreapprovalStatus: string | null;
    refundStatus: "none" | "requested" | "refunded";
    refundRequestedAt: string | null;
    inviteCode?: string | null;
    referralRewardsCount?: number;
  };
}

interface ActivePixState {
  paymentId: string;
  status: string;
  amountBRL: number;
  qrCode: string;
  qrCodeBase64: string;
  ticketUrl: string;
  expiresAt: string | null;
  planName: string;
}

function formatIsoBR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function AdminBillingTab({
  slug,
  barbershopName,
  userEmail,
  getAuthHeaders,
  onBillingUpdated,
}: AdminBillingTabProps) {
  const apiBase = `/api/t/${encodeURIComponent(slug)}/admin/billing`;

  const [data, setData] = useState<BillingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<TenantPlan>("profissional");
  const [payerEmail, setPayerEmail] = useState(userEmail ?? "");
  const [activePix, setActivePix] = useState<ActivePixState | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [generatingPix, setGeneratingPix] = useState(false);
  const [checkingPix, setCheckingPix] = useState(false);
  const [startingSub, setStartingSub] = useState(false);
  const [cancellingSub, setCancellingSub] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [contractOpen, setContractOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const loadBilling = useCallback(
    async (opts?: { checkPaymentId?: string; syncSubscription?: boolean }) => {
      try {
        const headers = await getAuthHeaders();
        const params = new URLSearchParams();
        if (opts?.checkPaymentId) {
          params.set("checkPaymentId", opts.checkPaymentId);
        }
        if (opts?.syncSubscription) {
          params.set("syncSubscription", "1");
        }
        const qs = params.toString();
        const res = await fetch(`${apiBase}${qs ? `?${qs}` : ""}`, {
          headers,
          cache: "no-store",
        });
        const json = (await res.json()) as BillingResponse & { error?: string };
        if (!res.ok) {
          throw new Error(json.error || "Erro ao carregar dados de assinatura.");
        }
        setData(json);
        setSelectedPlan(json.tenant.plan);
        return json;
      } catch (err) {
        setFeedback({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Não foi possível carregar sua assinatura.",
        });
        return null;
      } finally {
        setLoading(false);
      }
    },
    [apiBase, getAuthHeaders]
  );

  useEffect(() => {
    const isReturn =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("mp_return") === "1";
    loadBilling({ syncSubscription: isReturn }).then((res) => {
      if (isReturn && res && !res.billing.locked) {
        setFeedback({
          type: "success",
          text: "Assinatura sincronizada com sucesso! Seu sistema está liberado.",
        });
        onBillingUpdated();
      }
    });
  }, [loadBilling, onBillingUpdated]);

  useEffect(() => {
    if (userEmail && !payerEmail) {
      setPayerEmail(userEmail);
    }
  }, [userEmail, payerEmail]);

  async function handlePlanSelect(planId: TenantPlan) {
    setSelectedPlan(planId);
    setActivePix(null);
    if (!data || data.tenant.plan === planId) return;
    setSavingPlan(true);
    try {
      const headers = await getAuthHeaders();
      await fetch(apiBase, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      await loadBilling();
    } finally {
      setSavingPlan(false);
    }
  }

  async function handleGeneratePix() {
    setGeneratingPix(true);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${apiBase}/pix`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlan,
          payerEmail: payerEmail.trim() || userEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Erro ao gerar Pix.");
      }
      setActivePix({
        ...json.pix,
        planName: json.plan?.name ?? selectedPlan,
      });
      setFeedback({
        type: "info",
        text: "QR Code Pix gerado! Assim que pagar, clique em 'Já paguei — Verificar agora' para liberar na hora.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao gerar Pix.",
      });
    } finally {
      setGeneratingPix(false);
    }
  }

  async function handleCheckPixNow() {
    if (!activePix) return;
    setCheckingPix(true);
    setFeedback(null);
    try {
      const res = await loadBilling({ checkPaymentId: activePix.paymentId });
      if (res?.paymentCheckedStatus === "approved") {
        setActivePix(null);
        setFeedback({
          type: "success",
          text: "Pagamento Pix confirmado! Sua barbearia foi liberada com sucesso.",
        });
        await onBillingUpdated();
      } else {
        setFeedback({
          type: "info",
          text: "Pagamento ainda em processamento no Mercado Pago. Aguarde alguns segundos e clique novamente.",
        });
      }
    } finally {
      setCheckingPix(false);
    }
  }

  async function handleStartRecurringCard() {
    setStartingSub(true);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${apiBase}/subscription`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlan,
          payerEmail: payerEmail.trim() || userEmail,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Erro ao iniciar assinatura recorrente.");
      }
      const url = json.subscription?.initPoint;
      if (!url) {
        throw new Error("Mercado Pago não retornou link de checkout.");
      }
      window.location.href = url;
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Erro ao abrir checkout do Mercado Pago.",
      });
      setStartingSub(false);
    }
  }

  async function handleCancelRecurring() {
    if (
      !confirm(
        "Deseja cancelar a cobrança recorrente automática no cartão? Seu acesso continuará ativo até o fim do período já pago."
      )
    ) {
      return;
    }
    setCancellingSub(true);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${apiBase}/subscription`, {
        method: "DELETE",
        headers,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Erro ao cancelar.");
      setFeedback({
        type: "success",
        text: "Cobrança automática no cartão cancelada com sucesso.",
      });
      await loadBilling();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao cancelar assinatura.",
      });
    } finally {
      setCancellingSub(false);
    }
  }

  function handleCopyPix() {
    if (!activePix?.qrCode) return;
    navigator.clipboard?.writeText(activePix.qrCode).catch(() => {});
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  }

  const currentPlanObj =
    SAAS_PLANS.find((p) => p.id === selectedPlan) ?? SAAS_PLANS[1];

  const filledContract = useMemo(() => {
    if (!data?.billing.hasPaidBefore) return null;
    return buildClientContractClauses({
      barbershopName,
      responsibleName: data.tenant.ownerName || userEmail || barbershopName,
      documentId: data.tenant.documentId || `Conta: /${slug}`,
      phone: userEmail || "Cadastrado no painel",
      planName: currentPlanObj.name,
      monthlyPriceLabel: `${currentPlanObj.priceLabel}/mês`,
      dateLabel: formatIsoBR(data.billing.firstPaidAt),
    });
  }, [data, barbershopName, userEmail, slug, currentPlanObj]);

  if (loading || !data) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-sm text-zinc-400">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
        Carregando assinatura...
      </div>
    );
  }

  const { billing, tenant, mpConfigured } = data;

  return (
    <div className="space-y-5 pb-8">
      {/* Cabeçalho / Status da Licença */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 space-y-4 ${
          billing.locked
            ? "border-red-500/45 bg-gradient-to-br from-red-500/12 via-zinc-950 to-zinc-950"
            : billing.isInTrial
              ? "border-sky-500/40 bg-gradient-to-br from-sky-500/12 via-zinc-950 to-zinc-950"
              : "border-emerald-500/40 bg-gradient-to-br from-emerald-500/12 via-zinc-950 to-zinc-950"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                billing.locked
                  ? "bg-red-500/15 border-red-500/40 text-red-400"
                  : billing.isInTrial
                    ? "bg-sky-500/15 border-sky-500/40 text-sky-400"
                    : "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
              }`}
            >
              {billing.locked ? (
                <Lock className="w-5 h-5" />
              ) : billing.isInTrial ? (
                <Gift className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl uppercase tracking-wide text-white">
                  {billing.locked
                    ? billing.lockReason === "trial_expired"
                      ? "Período Gratuito Encerrado"
                      : "Assinatura Pendente"
                    : billing.isInTrial
                      ? "Licença de Teste Gratuita (30 Dias)"
                      : "Assinatura Ativa"}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                    billing.locked
                      ? "bg-red-500/20 text-red-300 border border-red-500/35"
                      : billing.isInTrial
                        ? "bg-sky-500/20 text-sky-300 border border-sky-500/35"
                        : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                  }`}
                >
                  {billing.locked
                    ? "Sistema Bloqueado"
                    : billing.isInTrial
                      ? `Restam ${billing.trialDaysLeft} ${
                          billing.trialDaysLeft === 1 ? "dia" : "dias"
                        }`
                      : "Liberado"}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 mt-1 leading-relaxed">
                {billing.locked
                  ? "O site público e as demais abas do painel ficam pausados até a confirmação do pagamento. Assim que você pagar abaixo via Pix ou Cartão, tudo é liberado automaticamente na hora."
                  : billing.isInTrial
                    ? `Você está usando o Navalhete 100% grátis até ${formatIsoBR(
                        billing.trialEndsAt
                      )}. Se quiser estender agora via Pix ou Cartão, os +30 dias comprados somam automaticamente com seus dias restantes do teste grátis!`
                    : `Sua barbearia está ativa e com todos os recursos liberados. Próximo vencimento: ${formatIsoBR(
                        billing.nextDueDate
                      )} (novos pagamentos somam +30 dias ao saldo atual).`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadBilling({ syncSubscription: true })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar
          </button>
        </div>

        {billing.hasRecurringSubscription && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-emerald-300 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Cobrança mensal automática ativa no Cartão de Crédito (Mercado Pago).
            </span>
            <button
              type="button"
              disabled={cancellingSub}
              onClick={handleCancelRecurring}
              className="text-[11px] font-bold text-red-300 hover:text-red-200 underline cursor-pointer disabled:opacity-50"
            >
              {cancellingSub ? "Cancelando..." : "Cancelar recorrência"}
            </button>
          </div>
        )}
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-2xl border p-3.5 text-xs flex items-start gap-2.5 ${
            feedback.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : feedback.type === "error"
                ? "border-red-500/40 bg-red-500/10 text-red-300"
                : "border-sky-500/40 bg-sky-500/10 text-sky-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Escolha do Plano */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg uppercase tracking-wide text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-400" />
              1. Escolha seu Plano (Preço de Lançamento)
            </h3>
            <p className="text-xs text-zinc-400">
              Sem fidelidade e sem comissão por corte.
            </p>
          </div>
          {savingPlan && (
            <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SAAS_PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => handlePlanSelect(plan.id as TenantPlan)}
                className={`text-left rounded-2xl border p-4 transition cursor-pointer space-y-2 ${
                  isSelected
                    ? "border-orange-500 bg-orange-500/12 shadow-lg shadow-orange-950/20"
                    : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg uppercase tracking-wide text-white">
                    {plan.name}
                  </span>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-orange-500 text-zinc-950 flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-3xl font-bold text-orange-400">
                    {plan.priceLabel}
                  </span>
                  <span className="text-[11px] text-zinc-400">{plan.period}</span>
                  {"originalPriceLabel" in plan && (
                    <span className="text-[11px] text-zinc-500 line-through ml-1">
                      {plan.originalPriceLabel}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400 leading-snug">
                  {plan.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pagamento via Mercado Pago (Pix ou Cartão Recorrente) */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-5 space-y-4">
        <div>
          <h3 className="font-display text-lg uppercase tracking-wide text-white flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-orange-400" />
            2. Pagamento Seguro via Mercado Pago
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Plano selecionado:{" "}
            <strong className="text-white">
              {currentPlanObj.name} — {currentPlanObj.priceLabel}/mês
            </strong>
          </p>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-zinc-400">
            E-mail para recibo / assinatura no Mercado Pago
          </label>
          <input
            type="email"
            value={payerEmail}
            onChange={(e) => setPayerEmail(e.target.value)}
            placeholder="seuemail@gmail.com"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Opção 1: Pix */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Pix Instantâneo
                  </h4>
                  <p className="text-[11px] text-zinc-400">
                    Libera +30 dias na hora após o pagamento
                  </p>
                </div>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed pt-1">
                Gera QR Code e código Copia e Cola oficial do Mercado Pago para
                pagar no app do seu banco.
              </p>
            </div>

            <button
              type="button"
              disabled={generatingPix || !mpConfigured}
              onClick={handleGeneratePix}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {generatingPix ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <QrCode className="w-4 h-4" />
              )}
              {generatingPix
                ? "Gerando Pix..."
                : `Gerar Pix (${currentPlanObj.priceLabel})`}
            </button>
          </div>

          {/* Opção 2: Cartão Recorrente */}
          <div className="rounded-2xl border border-orange-500/35 bg-orange-500/5 p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Cartão de Crédito (Recorrente)
                  </h4>
                  <p className="text-[11px] text-orange-300 font-semibold">
                    Renovação mensal automática • Nunca bloqueia
                  </p>
                </div>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed pt-1">
                Cadastre seu cartão no checkout seguro do Mercado Pago. A
                mensalidade renova sozinha todo mês e você pode cancelar quando
                quiser.
              </p>
            </div>

            <button
              type="button"
              disabled={startingSub || !mpConfigured}
              onClick={handleStartRecurringCard}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {startingSub ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ExternalLink className="w-4 h-4" />
              )}
              {startingSub
                ? "Abrindo Mercado Pago..."
                : `Assinar no Cartão (${currentPlanObj.priceLabel}/mês)`}
            </button>
          </div>
        </div>

        {/* QR Code Pix Gerado */}
        {activePix && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Pix Aguardando Pagamento • Plano {activePix.planName}
                </p>
                <p className="text-xs text-zinc-400">
                  Escaneie o QR Code ou copie o código abaixo no seu banco.
                </p>
              </div>
              <span className="font-display text-2xl text-white">
                {formatPriceBRL(Math.round(activePix.amountBRL * 100))}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              {activePix.qrCodeBase64 && (
                <div className="bg-white p-3 rounded-2xl shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`data:image/png;base64,${activePix.qrCodeBase64}`}
                    alt="QR Code Pix Mercado Pago"
                    className="w-44 h-44 object-contain"
                  />
                </div>
              )}

              <div className="flex-1 w-full space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-400">
                    Pix Copia e Cola
                  </label>
                  <textarea
                    readOnly
                    rows={3}
                    value={activePix.qrCode}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-[11px] font-mono text-zinc-300"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPix}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-bold text-white hover:border-emerald-500/60 cursor-pointer"
                  >
                    {copiedPix ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    {copiedPix ? "Código Copiado!" : "Copiar Código Pix"}
                  </button>

                  <button
                    type="button"
                    disabled={checkingPix}
                    onClick={handleCheckPixNow}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                  >
                    {checkingPix ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    {checkingPix
                      ? "Verificando..."
                      : "Já paguei — Verificar agora"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Aviso de aceite dos Termos de Uso */}
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Ao efetuar o pagamento, você concorda com os{" "}
          <Link
            href="/contratos?tipo=termos"
            target="_blank"
            className="text-orange-400 hover:underline font-semibold"
          >
            Termos de Uso
          </Link>{" "}
          do {SAAS_INFO.name}. O contrato nominal da sua barbearia é preenchido
          e liberado automaticamente aqui após a confirmação do pagamento.
        </p>

        {/* Fallback caso Mercado Pago ainda não tenha token configurado */}
        {!mpConfigured && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <p className="font-bold text-amber-300">
                Checkout automático do Mercado Pago em configuração
              </p>
              <p className="text-zinc-300">
                Você também pode pagar ou enviar seu comprovante diretamente pelo
                WhatsApp para liberação imediata.
              </p>
            </div>
            <a
              href={`https://wa.me/55${SAAS_INFO.contactWhatsapp}?text=${encodeURIComponent(
                `Olá! Quero ativar/renovar o plano ${currentPlanObj.name} (${currentPlanObj.priceLabel}/mês) da barbearia ${barbershopName} (/${slug}).`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:brightness-110 transition"
            >
              <MessageCircle className="w-4 h-4" />
              Pagar via WhatsApp
            </a>
          </div>
        )}
      </div>

      {/* Contrato Preenchido Automaticamente (liberado apenas após pagamento) */}
      {billing.hasPaidBefore && filledContract && (
        <div className="rounded-3xl border border-emerald-500/35 bg-emerald-500/5 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              Contrato de Assinatura Emitido
            </h3>
            <p className="text-xs text-zinc-300">
              Preenchido automaticamente para{" "}
              <strong className="text-white">{barbershopName}</strong> (Plano{" "}
              {currentPlanObj.name} • {currentPlanObj.priceLabel}/mês) após a
              confirmação do pagamento em {formatIsoBR(billing.firstPaidAt)}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setContractOpen(true)}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 transition cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Ver / Imprimir Contrato
          </button>
        </div>
      )}

      {/* Modal do Contrato Preenchido (somente leitura) */}
      {contractOpen && filledContract && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 my-8 max-h-[88vh] overflow-y-auto print:bg-white print:text-black">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                  Contrato Oficial • Pagamento Confirmado
                </p>
                <h3 className="font-display text-xl uppercase text-white mt-0.5">
                  {filledContract.title}
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  {filledContract.subtitle}
                </p>
                <p className="text-[11px] text-zinc-500">
                  Emitido em {filledContract.dateLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContractOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer print:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {filledContract.clauses.map((c) => (
                <div key={c.heading} className="space-y-1">
                  <h4 className="text-xs font-extrabold uppercase tracking-wide text-orange-300">
                    {c.heading}
                  </h4>
                  <p className="text-xs text-zinc-300 leading-relaxed text-justify">
                    {c.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-zinc-800 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Imprimir / PDF
              </button>
              <button
                type="button"
                onClick={() => setContractOpen(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Indique uma Barbearia e Ganhe 1 Mês Grátis */}
      {tenant.inviteCode && (
        <div className="rounded-3xl border border-orange-500/35 bg-gradient-to-br from-orange-500/10 via-zinc-950 to-zinc-950 p-5 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-orange-400 flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5" />
                Indique e Ganhe Mensalidade Grátis
              </p>
              <h3 className="font-display text-lg sm:text-xl uppercase tracking-wide text-white">
                Compartilhe seu link e ganhe +30 dias grátis!
              </h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Cada barbearia que se cadastrar pelo seu link de convite e pagar
                a 1ª mensalidade credita automaticamente{" "}
                <strong className="text-emerald-400">+30 dias grátis</strong> no
                seu saldo!
              </p>
            </div>
            {(tenant.referralRewardsCount ?? 0) > 0 && (
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-extrabold shrink-0">
                {tenant.referralRewardsCount}{" "}
                {tenant.referralRewardsCount === 1
                  ? "mês grátis ganho"
                  : "meses grátis ganhos"}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={`${
                typeof window !== "undefined"
                  ? window.location.origin
                  : "https://navalhete.vercel.app"
              }/?invite=${tenant.inviteCode}`}
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs font-mono text-orange-300"
            />
            <button
              type="button"
              onClick={() => {
                const url = `${
                  typeof window !== "undefined"
                    ? window.location.origin
                    : "https://navalhete.vercel.app"
                }/?invite=${tenant.inviteCode}`;
                navigator.clipboard?.writeText(url).catch(() => {});
                setCopiedInvite(true);
                setTimeout(() => setCopiedInvite(false), 2500);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-orange-400 transition cursor-pointer shrink-0"
            >
              {copiedInvite ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copiedInvite ? "Link Copiado!" : "Copiar Link"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Fala! Estou usando o ${SAAS_INFO.name} na minha barbearia (${barbershopName}) para agendamento e controle de caixa e está top demais. Testa 30 dias grátis pelo meu convite: ${
                  typeof window !== "undefined"
                    ? window.location.origin
                    : "https://navalhete.vercel.app"
                }/?invite=${tenant.inviteCode}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:brightness-110 transition shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Histórico de Pagamentos */}
      <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-5 space-y-3">
        <h3 className="font-display text-base uppercase tracking-wide text-white">
          Histórico de Pagamentos ({tenant.paymentHistory.length})
        </h3>
        {tenant.paymentHistory.length === 0 ? (
          <p className="text-xs text-zinc-500">
            Nenhum pagamento registrado ainda — aproveite seus 30 dias gratuitos!
          </p>
        ) : (
          <div className="space-y-2">
            {tenant.paymentHistory.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-zinc-100">
                    Ref. {p.monthRef} • {p.method}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    Pago em {formatIsoBR(p.paidAt)}
                    {p.notes ? ` — ${p.notes}` : ""}
                  </p>
                </div>
                <span className="font-bold text-emerald-400 shrink-0">
                  {formatPriceBRL(p.amountCents)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
