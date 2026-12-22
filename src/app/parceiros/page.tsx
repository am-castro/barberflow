"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  DollarSign,
  FileText,
  Handshake,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SAAS_INFO } from "@/config/barbershop";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { PartnerRecord } from "@/lib/partners-store";

export default function PartnersPage() {
  const [tab, setTab] = useState<"register" | "refer">("register");

  // Cadastro parceiro
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [acceptedContract, setAcceptedContract] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [registeredPartner, setRegisteredPartner] =
    useState<PartnerRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Indicação
  const [refCode, setRefCode] = useState("");
  const [shopName, setShopName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [sendingRef, setSendingRef] = useState(false);
  const [refSuccess, setRefSuccess] = useState("");

  const [errorMsg, setErrorMsg] = useState("");

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegistering(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register_partner",
          name,
          email,
          phone,
          pixKey,
          acceptedContract,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao cadastrar parceiro.");
      const partner = data.partner as PartnerRecord;
      setRegisteredPartner(partner);
      setRefCode(partner.referralCode);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao cadastrar parceiro."
      );
    } finally {
      setRegistering(false);
    }
  }

  async function handleSubmitReferral(e: React.FormEvent) {
    e.preventDefault();
    setSendingRef(true);
    setErrorMsg("");
    setRefSuccess("");
    try {
      const res = await fetch("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_referral",
          partnerId: registeredPartner?.id,
          referralCode: refCode,
          barbershopName: shopName,
          contactName,
          contactPhone,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao enviar indicação.");
      setRefSuccess(
        `Indicação de "${shopName}" registrada com sucesso! Assim que a venda fechar, sua comissão do 1º mês será liberada.`
      );
      setShopName("");
      setContactName("");
      setContactPhone("");
      setNotes("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao enviar indicação."
      );
    } finally {
      setSendingRef(false);
    }
  }

  function handleCopyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  function buildPartnerShareUrl(code: string): string {
    const clean = code.trim().toUpperCase();
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://navalhete.vercel.app";
    return `${origin}/?partner=${encodeURIComponent(clean)}`;
  }

  function handleCopyPartnerLink(code: string) {
    navigator.clipboard?.writeText(buildPartnerShareUrl(code)).catch(() => {});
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
                Programa de Parceiros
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
              Termo de Parceria
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Hero */}
        <section className="text-center space-y-4 max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest bg-orange-500/15 border border-orange-500/35 text-orange-300">
            <Handshake className="w-3.5 h-3.5" />
            Ganhe Indicando Barbearias
          </span>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-white leading-[1.04]">
            Indique uma barbearia e receba{" "}
            <span className="text-orange-400">100% do 1º mês</span> da venda fechada
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Conhece donos de barbearia ou barbeiros? Indique o{" "}
            <strong className="text-white">{SAAS_INFO.name}</strong>. Cada barbearia indicada por você que fechar assinatura paga a você integralmente o valor da primeira mensalidade direto no seu Pix.
          </p>
        </section>

        {/* 3 Regras Claras */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg uppercase text-white">
              1. Cadastre-se grátis
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Preencha seus dados, aceite o Termo de Parceria e receba na hora o seu código exclusivo de indicação.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-950 p-5 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg uppercase text-white">
              2. 100% do 1º mês no Pix
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Quando a barbearia indicada fechar negócio e pagar o 1º mês, o valor integral dessa primeira mensalidade é repassado para a sua chave Pix.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-zinc-950 p-5 space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg uppercase text-white">
              3. Teste 30 Dias + Comissão Segura
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              A barbearia indicada testa 30 dias grátis. Assim que ela aprovar o sistema e pagar a 1ª mensalidade, o valor integral vai direto para o seu Pix.
            </p>
          </div>
        </section>

        {/* Formulários */}
        <section className="max-w-2xl mx-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-zinc-900 border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setErrorMsg("");
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
                tab === "register"
                  ? "bg-orange-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              1. Quero ser Parceiro
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("refer");
                setErrorMsg("");
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
                tab === "refer"
                  ? "bg-orange-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              2. Indicar Barbearia
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          {tab === "register" ? (
            registeredPartner ? (
              <div className="space-y-4 text-center py-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="font-display text-2xl uppercase text-white">
                  Cadastro de Parceiro Confirmado!
                </h3>
                <p className="text-xs text-zinc-400">
                  Guarde o seu código exclusivo de indicação abaixo:
                </p>
                <div className="inline-flex items-center gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/10 px-5 py-3">
                  <span className="font-mono text-2xl font-extrabold text-orange-300 tracking-wider">
                    {registeredPartner.referralCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(registeredPartner.referralCode)}
                    className="p-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:text-orange-400 cursor-pointer"
                    title="Copiar código"
                  >
                    {copiedCode ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Link exclusivo ?partner=CODIGO */}
                <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2.5 text-left">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Seu Link Automático de Parceiro
                  </p>
                  <p className="text-xs text-zinc-300">
                    Envie este link para barbearias. Quando qualquer barbearia se cadastrar por ele e pagar a 1ª mensalidade, sua comissão é registrada automaticamente!
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      readOnly
                      value={buildPartnerShareUrl(registeredPartner.referralCode)}
                      className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-mono text-emerald-300"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPartnerLink(registeredPartner.referralCode)
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400 cursor-pointer shrink-0"
                    >
                      {copiedLink ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedLink ? "Link Copiado!" : "Copiar Link"}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setTab("refer")}
                    className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Indicar Minha Primeira Barbearia
                  </button>
                  <Link
                    href={`/contratos?tipo=parceiro&nome=${encodeURIComponent(
                      registeredPartner.name
                    )}&pix=${encodeURIComponent(
                      registeredPartner.pixKey
                    )}&codigo=${encodeURIComponent(
                      registeredPartner.referralCode
                    )}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs font-bold text-zinc-200 hover:border-orange-500/50 transition"
                  >
                    <FileText className="w-4 h-4 text-orange-400" />
                    Baixar Meu Termo (PDF)
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">
                      Nome completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">
                      WhatsApp *
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(85) 99999-9999"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">
                      E-mail
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@email.com"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-zinc-300">
                      Chave Pix (para receber) *
                    </label>
                    <input
                      type="text"
                      required
                      value={pixKey}
                      onChange={(e) => setPixKey(e.target.value)}
                      placeholder="CPF, e-mail, telefone ou aleatória"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedContract}
                    onChange={(e) => setAcceptedContract(e.target.checked)}
                    className="mt-0.5 accent-orange-500"
                  />
                  <span className="text-xs text-zinc-300 leading-relaxed">
                    Li e concordo com o{" "}
                    <Link
                      href="/contratos?tipo=parceiro"
                      target="_blank"
                      className="text-orange-400 underline font-bold"
                    >
                      Termo de Parceria Comercial
                    </Link>
                    , incluindo a regra de recebimento de <strong>100% do 1º mês</strong> ao fechar a venda e a{" "}
                    <strong>cláusula de reembolso/estorno</strong> caso o cliente indicado solicite reembolso dentro da garantia de 30 dias.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={registering}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 py-3.5 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-50 transition cursor-pointer"
                >
                  {registering ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Handshake className="w-4 h-4" />
                  )}
                  Gerar Meu Código de Parceiro
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleSubmitReferral} className="space-y-4">
              {refSuccess && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                  {refSuccess}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-300">
                  Seu Código de Parceiro *
                </label>
                <input
                  type="text"
                  required
                  value={refCode}
                  onChange={(e) => setRefCode(e.target.value.toUpperCase())}
                  placeholder="Ex: MARCOS123"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm font-mono uppercase text-orange-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-300">
                    Nome da Barbearia Indicada *
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Ex: Barbearia do Centro"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-300">
                    Nome do Responsável
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ex: João"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-300">
                  WhatsApp do Responsável da Barbearia *
                </label>
                <input
                  type="text"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="(85) 99999-9999"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-300">
                  Observações (opcional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Já conversei com ele, quer ver demonstração amanhã..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm text-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={sendingRef}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition cursor-pointer"
              >
                {sendingRef ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Registrar Indicação
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
