"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  FileText,
  Handshake,
  Loader2,
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  XCircle,
} from "lucide-react";
import { formatPriceBRL, SAAS_INFO } from "@/config/barbershop";
import { ThemeToggle } from "@/components/ThemeToggle";
import { createGoogleProvider, getClientAuth } from "@/lib/firebase-client";
import { formatPhoneInput } from "@/lib/phone";
import type { PartnerRecord } from "@/lib/partners-store";
import type { PartnerLiveReferralItem } from "@/app/api/partner-portal/route";

interface PartnerSummary {
  totalReferred: number;
  inTrial: number;
  expiredInvalid: number;
  paidCount: number;
  pendingCommissionCents: number;
  paidCommissionCents: number;
  debtCents: number;
  netAvailableCents: number;
}

export default function PartnersPage() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const authRef = useRef<Auth | null>(null);

  const [loadingPortal, setLoadingPortal] = useState(false);
  const [partner, setPartner] = useState<PartnerRecord | null>(null);
  const [items, setItems] = useState<PartnerLiveReferralItem[]>([]);
  const [summary, setSummary] = useState<PartnerSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Formulário de ativação de parceiro
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [acceptedContract, setAcceptedContract] = useState(true);
  const [registering, setRegistering] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadPortal = useCallback(async (user: User) => {
    setLoadingPortal(true);
    setErrorMsg("");
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/partner-portal", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao carregar painel.");
      setPartner(data.partner ?? null);
      setItems(Array.isArray(data.items) ? data.items : []);
      setSummary(data.summary ?? null);
      if (!data.partner && user.displayName) {
        setName((prev) => prev || user.displayName || "");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao carregar painel do parceiro."
      );
    } finally {
      setLoadingPortal(false);
    }
  }, []);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    getClientAuth().then((auth) => {
      authRef.current = auth;
      if (!auth) {
        setAuthReady(true);
        return;
      }
      getRedirectResult(auth).catch(() => {});
      unsub = onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        setAuthReady(true);
        if (user) {
          loadPortal(user);
        } else {
          setPartner(null);
          setItems([]);
          setSummary(null);
        }
      });
    });
    return () => {
      if (unsub) unsub();
    };
  }, [loadPortal]);

  function handleGoogleLogin(useRedirect = false) {
    const auth = authRef.current;
    if (!auth) {
      setErrorMsg("Autenticação carregando. Tente novamente em 1 segundo.");
      return;
    }
    setSigningIn(true);
    setErrorMsg("");
    const provider = createGoogleProvider();

    if (useRedirect) {
      signInWithRedirect(auth, provider).catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : "Erro ao redirecionar."
        );
        setSigningIn(false);
      });
      return;
    }

    signInWithPopup(auth, provider)
      .then(() => setSigningIn(false))
      .catch((err) => {
        const code = (err as { code?: string })?.code ?? "";
        if (
          code === "auth/popup-blocked" ||
          code === "auth/popup-closed-by-user" ||
          code === "auth/cancelled-popup-request"
        ) {
          signInWithRedirect(auth, provider).catch(() => setSigningIn(false));
          return;
        }
        setErrorMsg(
          err instanceof Error ? err.message : "Erro ao entrar com Google."
        );
        setSigningIn(false);
      });
  }

  async function handleLogout() {
    if (authRef.current) {
      await signOut(authRef.current);
    }
  }

  async function handleActivatePartner(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    setRegistering(true);
    setErrorMsg("");
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/partner-portal", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          phone,
          pixKey,
          acceptedContract,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao ativar cadastro.");
      await loadPortal(firebaseUser);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao ativar conta de parceiro."
      );
    } finally {
      setRegistering(false);
    }
  }

  function getPartnerShareUrl(code: string): string {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://navalhete.vercel.app";
    return `${origin}/?partner=${encodeURIComponent(code)}`;
  }

  function handleCopyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  function handleCopyLink(code: string) {
    navigator.clipboard?.writeText(getPartnerShareUrl(code)).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-orange-500/40 bg-black shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-navalhete.jpg"
                alt={SAAS_INFO.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="font-display text-lg uppercase tracking-wider text-white block leading-none">
                {SAAS_INFO.name}
              </span>
              <span className="block mt-1 text-[10px] leading-tight uppercase tracking-wider text-orange-400 font-bold truncate">
                Portal do Parceiro
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/contratos?tipo=parceiro"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:border-orange-500/50 hover:text-orange-300 transition"
            >
              <FileText className="w-3.5 h-3.5 text-orange-400" />
              Termo
            </Link>
            {firebaseUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:text-red-400 cursor-pointer transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Início
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {errorMsg && (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!authReady || loadingPortal ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-zinc-400">
            <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
            <span>Carregando portal do parceiro...</span>
          </div>
        ) : !firebaseUser ? (
          /* APRESENTAÇÃO + LOGIN DO PARCEIRO */
          <div className="space-y-8">
            <section className="text-center space-y-4 max-w-3xl mx-auto">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest bg-orange-500/15 border border-orange-500/35 text-orange-300">
                <Handshake className="w-3.5 h-3.5" />
                Programa de Parceiros Navalhete
              </span>
              <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-white leading-[1.04]">
                Indique barbearias e ganhe{" "}
                <span className="text-orange-400">100% do 1º mês</span> no Pix
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                Entre com sua conta Google, gere seu link exclusivo e acompanhe
                em tempo real cada barbearia indicada — se está no período de
                testes de 30 dias, se já pagou ou se expirou.
              </p>

              <div className="max-w-sm mx-auto pt-3 space-y-2.5">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => handleGoogleLogin(false)}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-orange-500 px-6 py-4 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-50 transition cursor-pointer shadow-xl shadow-orange-950/35"
                >
                  {signingIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  {signingIn ? "Conectando..." : "Entrar com Google (Parceiro)"}
                </button>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => handleGoogleLogin(true)}
                  className="w-full text-[11px] text-zinc-500 hover:text-zinc-300 py-1 cursor-pointer"
                >
                  Problemas com pop-up? Entrar por redirecionamento
                </button>
              </div>
            </section>

            {/* 3 Regras Transparentes */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-2">
                <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg uppercase text-white">
                  1. Link &amp; Código Exclusivo
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Compartilhe seu link <span className="font-mono text-orange-300">?partner=CODIGO</span> ou passe seu código para a barbearia informar no cadastro ou nos ajustes antes de pagar.
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-500/30 bg-zinc-950 p-5 space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <DollarSign className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg uppercase text-white">
                  2. 100% do 1º Mês Pago
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  A barbearia testa 30 dias grátis. Assim que pagar a 1ª mensalidade (mesmo que depois do teste expirar), o valor integral vai para o seu saldo Pix.
                </p>
              </div>

              <div className="rounded-2xl border border-amber-500/30 bg-zinc-950 p-5 space-y-2">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg uppercase text-white">
                  3. Cancelamento / Saldo Negativo
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Em caso de cancelamento/estorno de uma venda cuja comissão já foi repassada, o valor fica como saldo negativo e é compensado automaticamente nas próximas indicações.
                </p>
              </div>
            </section>
          </div>
        ) : !partner ? (
          /* CADASTRO RÁPIDO DE PARCEIRO (APÓS LOGIN GOOGLE) */
          <form
            onSubmit={handleActivatePartner}
            className="max-w-xl mx-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 space-y-5 shadow-2xl"
          >
            <div className="space-y-1">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-orange-400">
                Ativar Conta de Parceiro
              </span>
              <h2 className="font-display text-2xl uppercase text-white">
                Complete seus dados para gerar seu link
              </h2>
              <p className="text-xs text-zinc-400">
                Conectado como <strong>{firebaseUser.email}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Nome completo *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome completo"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                  placeholder="(85) 99999-9999"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Chave Pix (para receber) *
                </label>
                <input
                  type="text"
                  required
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="CPF, e-mail, celular ou aleatória"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200 leading-relaxed">
              <strong>Regra de cancelamento:</strong> em caso de cancelamento ou
              estorno de uma venda cuja comissão já foi paga, o valor ficará como{" "}
              <strong>saldo negativo (dívida)</strong> e será abatido
              automaticamente das suas próximas indicações fechadas.
            </div>

            <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedContract}
                onChange={(e) => setAcceptedContract(e.target.checked)}
                className="mt-0.5 accent-orange-500"
              />
              <span>
                Li e concordo com o{" "}
                <Link
                  href="/contratos?tipo=parceiro"
                  target="_blank"
                  className="text-orange-400 hover:underline font-semibold"
                >
                  Termo de Parceria do {SAAS_INFO.name}
                </Link>
                , incluindo a regra de compensação de saldo negativo em caso de
                cancelamento.
              </span>
            </label>

            <button
              type="submit"
              disabled={registering || !acceptedContract}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
            >
              {registering ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Handshake className="w-4 h-4" />
              )}
              {registering
                ? "Ativando..."
                : "Ativar e Gerar Meu Link de Parceiro"}
            </button>
          </form>
        ) : (
          /* DASHBOARD DO PARCEIRO AUTENTICADO */
          <div className="space-y-6">
            {/* Cabeçalho + Link Exclusivo */}
            <div className="rounded-3xl border border-orange-500/40 bg-gradient-to-br from-orange-500/12 via-zinc-950 to-zinc-950 p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-orange-400">
                    Parceiro Ativo • {partner.email}
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl uppercase text-white mt-0.5">
                    Olá, {partner.name}!
                  </h1>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Chave Pix cadastrada:{" "}
                    <strong className="text-zinc-200">{partner.pixKey}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadPortal(firebaseUser)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Atualizar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(partner.referralCode)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/15 px-3 py-2 text-xs font-mono font-extrabold text-orange-300 hover:bg-orange-500 hover:text-zinc-950 transition cursor-pointer"
                  >
                    {copiedCode ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedCode ? "Copiado!" : partner.referralCode}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Seu Link de Indicação (envie para barbearias)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    value={getPartnerShareUrl(partner.referralCode)}
                    className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs font-mono text-emerald-300"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyLink(partner.referralCode)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-orange-400 cursor-pointer shrink-0"
                  >
                    {copiedLink ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    {copiedLink ? "Link Copiado!" : "Copiar Link"}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Fala! Conheça o ${SAAS_INFO.name}, sistema completo de agendamento online e gestão financeira para barbearias. Teste 30 dias grátis pelo meu link (ou use o código ${partner.referralCode}): ${getPartnerShareUrl(
                        partner.referralCode
                      )}`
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
            </div>

            {/* Resumo Financeiro + Saldo Negativo */}
            {summary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div
                  className={`rounded-2xl border p-4 space-y-1 ${
                    summary.netAvailableCents < 0
                      ? "border-red-500/45 bg-red-500/10"
                      : "border-emerald-500/35 bg-emerald-500/10"
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    {summary.netAvailableCents < 0
                      ? "Saldo Negativo (Dívida)"
                      : "Saldo a Receber (Pix)"}
                  </p>
                  <p
                    className={`font-display text-2xl font-bold ${
                      summary.netAvailableCents < 0
                        ? "text-red-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {formatPriceBRL(summary.netAvailableCents)}
                  </p>
                  <p className="text-[10px] text-zinc-400">
                    {summary.netAvailableCents < 0
                      ? "Abatido automaticamente na próxima indicação"
                      : "Pronto para repasse no Pix"}
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Já Recebido
                  </p>
                  <p className="font-display text-2xl font-bold text-white">
                    {formatPriceBRL(summary.paidCommissionCents)}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {summary.paidCount}{" "}
                    {summary.paidCount === 1
                      ? "venda confirmada"
                      : "vendas confirmadas"}
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Em Teste (30d)
                  </p>
                  <p className="font-display text-2xl font-bold text-sky-400">
                    {summary.inTrial}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    Avaliando o sistema
                  </p>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Expirados (Inválidos)
                  </p>
                  <p className="font-display text-2xl font-bold text-amber-400">
                    {summary.expiredInvalid}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    Voltam a valer se pagarem
                  </p>
                </div>
              </div>
            )}

            {/* Aviso fixo sobre regra de saldo negativo */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/8 px-4 py-3 text-xs text-amber-200/90 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Aviso importante:</strong> em caso de cancelamento ou
                estorno de uma indicação já paga, o valor correspondente fica
                como <strong>saldo negativo</strong> na sua conta — quando uma
                nova barbearia fechar pelo seu link, o valor é usado primeiro
                para quitar essa dívida antes de liberar novos Pix.
              </span>
            </div>

            {/* Lista de Barbearias Indicadas */}
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl uppercase tracking-wide text-white flex items-center gap-2">
                  <Store className="w-5 h-5 text-orange-400" />
                  Barbearias Indicadas por Você ({items.length})
                </h2>
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center space-y-2">
                  <p className="text-sm font-bold text-zinc-300">
                    Nenhuma barbearia cadastrada com seu código ainda
                  </p>
                  <p className="text-xs text-zinc-500 max-w-md mx-auto">
                    Compartilhe seu link acima ou informe o código{" "}
                    <strong className="text-orange-400 font-mono">
                      {partner.referralCode}
                    </strong>{" "}
                    para a barbearia colocar na hora do cadastro (ou nos Ajustes
                    antes do 1º pagamento).
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item) => {
                    const badgeClass =
                      item.status === "commission_paid" ||
                      item.status === "paid_pending_commission"
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/35"
                        : item.status === "trial"
                          ? "bg-sky-500/15 text-sky-300 border-sky-500/35"
                          : item.status === "expired_unpaid"
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/35"
                            : "bg-red-500/15 text-red-300 border-red-500/35";

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-white">
                                {item.barbershopName}
                              </h3>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${badgeClass}`}
                              >
                                {item.status === "trial" && (
                                  <Clock className="w-3 h-3" />
                                )}
                                {(item.status === "commission_paid" ||
                                  item.status ===
                                    "paid_pending_commission") && (
                                  <CheckCircle2 className="w-3 h-3" />
                                )}
                                {(item.status === "expired_unpaid" ||
                                  item.status === "cancelled_debt") && (
                                  <XCircle className="w-3 h-3" />
                                )}
                                {item.statusLabel}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                              {item.statusDetail}
                            </p>
                          </div>

                          {item.commissionCents !== 0 && (
                            <span
                              className={`text-sm font-extrabold shrink-0 ${
                                item.commissionCents < 0
                                  ? "text-red-400"
                                  : "text-emerald-400"
                              }`}
                            >
                              {item.commissionCents > 0 ? "+" : ""}
                              {formatPriceBRL(item.commissionCents)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
