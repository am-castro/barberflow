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
  Lock,
  Printer,
  Scale,
  ShieldCheck,
} from "lucide-react";
import { SAAS_INFO, SAAS_PLANS } from "@/config/barbershop";
import {
  buildClientContractClauses,
  buildPartnerContractClauses,
  buildTermsOfUseClauses,
} from "@/lib/contracts";
import { ThemeToggle } from "@/components/ThemeToggle";

type LegalTab = "terms" | "client" | "partner";

function ContractsContent() {
  const searchParams = useSearchParams();
  const rawTipo = searchParams.get("tipo");
  const initialTab: LegalTab =
    rawTipo === "parceiro"
      ? "partner"
      : rawTipo === "cliente"
        ? "client"
        : "terms";

  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);
  const [dateLabel, setDateLabel] = useState("");
  const [copied, setCopied] = useState(false);

  // Dados somente-leitura vindos por URL (ex: após cadastro de parceiro)
  const partnerName = searchParams.get("nome") ?? "";
  const partnerPix = searchParams.get("pix") ?? "";
  const partnerCode = searchParams.get("codigo") ?? "";

  useEffect(() => {
    setDateLabel(
      new Date().toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  const doc = useMemo(() => {
    const dt = dateLabel || "____/____/______";
    if (activeTab === "terms") {
      return buildTermsOfUseClauses(dt);
    }
    if (activeTab === "partner") {
      return buildPartnerContractClauses({
        partnerName,
        documentId: "",
        phone: "",
        email: "",
        pixKey: partnerPix,
        referralCode: partnerCode,
        dateLabel: dt,
      });
    }
    return buildClientContractClauses({
      barbershopName: "[PREENCHIDO AUTOMATICAMENTE APÓS O PAGAMENTO]",
      responsibleName: "[RESPONSÁVEL DA BARBEARIA]",
      documentId: "[CADASTRO CONFIRMADO]",
      phone: "[WHATSAPP DA BARBEARIA]",
      planName: SAAS_PLANS[1]?.name ?? "Profissional",
      monthlyPriceLabel: `${SAAS_PLANS[1]?.priceLabel ?? "R$ 49"}/mês`,
      dateLabel: dt,
    });
  }, [activeTab, dateLabel, partnerName, partnerPix, partnerCode]);

  function buildPlainText(): string {
    const lines = [
      `*${doc.title}*`,
      doc.subtitle,
      `Data: ${doc.dateLabel}`,
      "",
      ...doc.clauses.flatMap((c) => [`*${c.heading}*`, c.body, ""]),
    ];
    return lines.join("\n");
  }

  function handleCopy() {
    navigator.clipboard?.writeText(buildPlainText()).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
                Termos de Uso &amp; Contratos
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
        {/* Seletor de Documentos (somente leitura) */}
        <div className="space-y-4 print:hidden">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("terms")}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer flex items-center gap-3 ${
                activeTab === "terms"
                  ? "border-orange-500 bg-orange-500/10"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center shrink-0">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Termos de Uso</p>
                <p className="text-xs text-zinc-400">
                  Regras gerais da plataforma e teste 30 dias
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("client")}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer flex items-center gap-3 ${
                activeTab === "client"
                  ? "border-orange-500 bg-orange-500/10"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Contrato de Assinatura
                </p>
                <p className="text-xs text-zinc-400">
                  Emitido automaticamente após pagamento
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("partner")}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer flex items-center gap-3 ${
                activeTab === "partner"
                  ? "border-orange-500 bg-orange-500/10"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <Handshake className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Termo de Parceria
                </p>
                <p className="text-xs text-zinc-400">
                  Regras para parceiros indicadores
                </p>
              </div>
            </button>
          </div>

          {activeTab === "client" && (
            <div className="rounded-2xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-xs text-sky-200 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                <strong>Modelo somente leitura:</strong> o contrato nominal da
                sua barbearia não precisa ser preenchido manualmente — ele é
                gerado e preenchido <strong>automaticamente</strong> na aba{" "}
                <strong>Assinatura</strong> do seu painel assim que o primeiro
                pagamento for confirmado.
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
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

        {/* Documento Formal (somente leitura, imprimível em PDF limpo) */}
        <article className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-10 space-y-6 shadow-2xl print:shadow-none print:border-0 print:bg-white print:text-black print:p-6">
          <div className="border-b border-zinc-800 print:border-zinc-300 pb-5 space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-orange-400 print:text-black flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 print:hidden" />
              {SAAS_INFO.name} • Documento Oficial
            </p>
            <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-white print:text-black">
              {doc.title}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 print:text-zinc-700">
              {doc.subtitle}
            </p>
            <p className="text-xs text-zinc-500 print:text-zinc-600">
              Atualizado em {doc.dateLabel}
            </p>
          </div>

          <div className="space-y-5">
            {doc.clauses.map((c) => (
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
