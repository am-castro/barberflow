"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Handshake,
  MessageCircle,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { SAAS_INFO, SAAS_PLANS } from "@/config/barbershop";
import {
  buildClientContractClauses,
  buildPartnerContractClauses,
} from "@/lib/contracts";
import { ThemeToggle } from "@/components/ThemeToggle";

function ContractsContent() {
  const searchParams = useSearchParams();
  const initialType =
    searchParams.get("tipo") === "parceiro" ? "partner" : "client";

  const [contractType, setContractType] = useState<"client" | "partner">(
    initialType
  );
  const [dateLabel, setDateLabel] = useState("");
  const [copied, setCopied] = useState(false);

  // Client fields
  const [barbershopName, setBarbershopName] = useState("");
  const [responsibleName, setResponsibleName] = useState("");
  const [clientDoc, setClientDoc] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [planName, setPlanName] = useState<string>(
    SAAS_PLANS[1]?.name ?? SAAS_PLANS[0]?.name ?? "Profissional"
  );
  const [monthlyPriceLabel, setMonthlyPriceLabel] = useState<string>(
    SAAS_PLANS[1]?.priceLabel ?? SAAS_PLANS[0]?.priceLabel ?? "R$ 89/mês"
  );

  // Partner fields
  const [partnerName, setPartnerName] = useState(
    searchParams.get("nome") ?? ""
  );
  const [partnerDoc, setPartnerDoc] = useState("");
  const [partnerPhone, setPartnerPhone] = useState("");
  const [partnerEmail, setPartnerEmail] = useState("");
  const [partnerPix, setPartnerPix] = useState(searchParams.get("pix") ?? "");
  const [partnerCode, setPartnerCode] = useState(
    searchParams.get("codigo") ?? ""
  );

  useEffect(() => {
    setDateLabel(
      new Date().toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  const contract = useMemo(() => {
    if (contractType === "partner") {
      return buildPartnerContractClauses({
        partnerName,
        documentId: partnerDoc,
        phone: partnerPhone,
        email: partnerEmail,
        pixKey: partnerPix,
        referralCode: partnerCode,
        dateLabel: dateLabel || "____/____/______",
      });
    }
    return buildClientContractClauses({
      barbershopName,
      responsibleName,
      documentId: clientDoc,
      phone: clientPhone,
      planName,
      monthlyPriceLabel,
      dateLabel: dateLabel || "____/____/______",
    });
  }, [
    contractType,
    partnerName,
    partnerDoc,
    partnerPhone,
    partnerEmail,
    partnerPix,
    partnerCode,
    barbershopName,
    responsibleName,
    clientDoc,
    clientPhone,
    planName,
    monthlyPriceLabel,
    dateLabel,
  ]);

  function buildPlainText(): string {
    const lines = [
      `*${contract.title}*`,
      contract.subtitle,
      `Data: ${contract.dateLabel}`,
      "",
      ...contract.clauses.flatMap((c) => [`*${c.heading}*`, c.body, ""]),
      "Declaro que li e concordo integralmente com os termos acima.",
    ];
    return lines.join("\n");
  }

  function handleCopy() {
    navigator.clipboard?.writeText(buildPlainText()).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleSendWhatsApp() {
    const digits = SAAS_INFO.contactWhatsapp.replace(/\D/g, "");
    const phone = digits.startsWith("55") ? digits : `55${digits}`;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(
      buildPlainText()
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-zinc-100 print:bg-white print:text-black">
      {/* Header (oculto na impressão) */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md print:hidden">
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
                Contratos &amp; Termos
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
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

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 print:p-0 print:max-w-none">
        {/* Seletor + Campos (oculto na impressão) */}
        <div className="space-y-5 print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setContractType("client")}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer flex items-center gap-3 ${
                contractType === "client"
                  ? "border-orange-500 bg-orange-500/10"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Termo de Adesão — Cliente (Barbearia)
                </p>
                <p className="text-xs text-zinc-400">
                  Inclui Garantia de Reembolso de 30 dias (1º mês)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setContractType("partner")}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer flex items-center gap-3 ${
                contractType === "partner"
                  ? "border-orange-500 bg-orange-500/10"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <Handshake className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Termo de Parceria — Parceiro Indicador
                </p>
                <p className="text-xs text-zinc-400">
                  100% do 1º mês + Cláusula de estorno por reembolso
                </p>
              </div>
            </button>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              Preencha os dados para gerar o documento
            </p>

            {contractType === "client" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={barbershopName}
                  onChange={(e) => setBarbershopName(e.target.value)}
                  placeholder="Nome da Barbearia"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={responsibleName}
                  onChange={(e) => setResponsibleName(e.target.value)}
                  placeholder="Nome do Responsável"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={clientDoc}
                  onChange={(e) => setClientDoc(e.target.value)}
                  placeholder="CPF ou CNPJ"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="WhatsApp"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <select
                  value={planName}
                  onChange={(e) => {
                    const selected = SAAS_PLANS.find(
                      (p) => p.name === e.target.value
                    );
                    setPlanName(e.target.value);
                    if (selected) setMonthlyPriceLabel(selected.priceLabel);
                  }}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                >
                  {SAAS_PLANS.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} ({p.priceLabel})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={monthlyPriceLabel}
                  onChange={(e) => setMonthlyPriceLabel(e.target.value)}
                  placeholder="Valor mensal (ex: R$ 79,90/mês)"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Nome Completo do Parceiro"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={partnerDoc}
                  onChange={(e) => setPartnerDoc(e.target.value)}
                  placeholder="CPF do Parceiro"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={partnerPhone}
                  onChange={(e) => setPartnerPhone(e.target.value)}
                  placeholder="WhatsApp"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="email"
                  value={partnerEmail}
                  onChange={(e) => setPartnerEmail(e.target.value)}
                  placeholder="E-mail"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={partnerPix}
                  onChange={(e) => setPartnerPix(e.target.value)}
                  placeholder="Chave Pix"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  value={partnerCode}
                  onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                  placeholder="Código de Indicação"
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm font-mono uppercase text-orange-300"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Imprimir / Salvar PDF
              </button>
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                Enviar Aceite no WhatsApp
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied ? "Copiado!" : "Copiar Texto"}
              </button>
            </div>
          </div>
        </div>

        {/* Documento Formal (imprimível em PDF limpo) */}
        <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-10 space-y-6 shadow-2xl print:shadow-none print:border-0 print:bg-white print:text-black print:p-6">
          <div className="border-b border-zinc-800 print:border-zinc-300 pb-5 space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-orange-400 print:text-black">
              {SAAS_INFO.name} • Documento de Concordância
            </p>
            <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-white print:text-black">
              {contract.title}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 print:text-zinc-700">
              {contract.subtitle}
            </p>
            <p className="text-xs text-zinc-500 print:text-zinc-600">
              Emitido em {contract.dateLabel}
            </p>
          </div>

          <div className="space-y-5">
            {contract.clauses.map((c) => (
              <div key={c.heading} className="space-y-1.5">
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-orange-300 print:text-black">
                  {c.heading}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 print:text-zinc-800 leading-relaxed text-justify">
                  {c.body}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-8 mt-8 border-t border-zinc-800 print:border-zinc-300 grid grid-cols-1 sm:grid-cols-2 gap-8 text-center">
            <div className="space-y-1">
              <div className="border-b border-zinc-700 print:border-zinc-500 h-10" />
              <p className="text-xs font-bold text-white print:text-black">
                {SAAS_INFO.name} (Plataforma Contratada)
              </p>
              <p className="text-[11px] text-zinc-500 print:text-zinc-600">
                WhatsApp: {SAAS_INFO.contactWhatsapp}
              </p>
            </div>
            <div className="space-y-1">
              <div className="border-b border-zinc-700 print:border-zinc-500 h-10" />
              <p className="text-xs font-bold text-white print:text-black">
                {contractType === "partner"
                  ? partnerName || "Assinatura do Parceiro(a)"
                  : responsibleName || "Assinatura do Responsável"}
              </p>
              <p className="text-[11px] text-zinc-500 print:text-zinc-600">
                {contractType === "partner"
                  ? partnerDoc || "CPF"
                  : clientDoc || "CPF / CNPJ"}
              </p>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}

export default function ContractsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400">
          Carregando documento...
        </div>
      }
    >
      <ContractsContent />
    </Suspense>
  );
}
