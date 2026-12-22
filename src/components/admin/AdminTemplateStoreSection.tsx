"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  Flame,
  LayoutTemplate,
  Loader2,
  Palette,
  QrCode,
  Scissors,
  ShoppingBag,
  X,
} from "lucide-react";
import { formatPriceBRL, SAAS_INFO } from "@/config/barbershop";
import {
  DEFAULT_TEMPLATE_ID,
  LANDING_TEMPLATES,
  type LandingTemplateId,
  type LandingTemplateItem,
} from "@/config/templates";

interface AdminTemplateStoreSectionProps {
  slug: string;
  barbershopName: string;
  barbershopAddress?: string;
  buyerEmail?: string;
  accentColor?: string;
  activeTemplateId?: LandingTemplateId;
  ownedTemplateIds?: LandingTemplateId[];
  getAuthHeaders: () => Promise<Record<string, string>>;
  onTemplateActivated?: (nextId: LandingTemplateId) => void;
}

interface TemplatePixState {
  paymentId: string;
  amountBRL: number;
  qrCode: string;
  qrCodeBase64: string;
}

export function AdminTemplateStoreSection({
  slug,
  accentColor,
  activeTemplateId = DEFAULT_TEMPLATE_ID,
  ownedTemplateIds = [DEFAULT_TEMPLATE_ID],
  getAuthHeaders,
  onTemplateActivated,
}: AdminTemplateStoreSectionProps) {
  const [mounted, setMounted] = useState(false);
  const [currentActive, setCurrentActive] =
    useState<LandingTemplateId>(activeTemplateId);
  const [ownedIds, setOwnedIds] = useState<LandingTemplateId[]>(
    Array.from(new Set([DEFAULT_TEMPLATE_ID, ...(ownedTemplateIds ?? [])]))
  );
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [buyModal, setBuyModal] = useState<LandingTemplateItem | null>(null);
  const [pixData, setPixData] = useState<TemplatePixState | null>(null);
  const [generatingPix, setGeneratingPix] = useState(false);
  const [checkingPix, setCheckingPix] = useState(false);
  const [modalMsg, setModalMsg] = useState<{
    type: "error" | "info" | "success";
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setCurrentActive(activeTemplateId);
  }, [activeTemplateId]);

  useEffect(() => {
    setOwnedIds(
      Array.from(new Set([DEFAULT_TEMPLATE_ID, ...(ownedTemplateIds ?? [])]))
    );
  }, [ownedTemplateIds]);

  const ownedSet = new Set<LandingTemplateId>(ownedIds);

  async function handleActivate(tplId: LandingTemplateId) {
    setActivatingId(tplId);
    setFeedback(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/t/${encodeURIComponent(slug)}/admin/template`,
        {
          method: "PUT",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ templateId: tplId }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao ativar template.");
      setCurrentActive(tplId);
      onTemplateActivated?.(tplId);
      setFeedback({
        type: "success",
        text: "Template ativado! Abra o site da sua barbearia para ver o novo visual.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao ativar template.",
      });
    } finally {
      setActivatingId(null);
    }
  }

  function openBuyModal(tpl: LandingTemplateItem) {
    setBuyModal(tpl);
    setPixData(null);
    setModalMsg(null);
    setCopied(false);
  }

  function closeBuyModal() {
    setBuyModal(null);
    setPixData(null);
    setModalMsg(null);
  }

  async function handleGenerateTemplatePix() {
    if (!buyModal) return;
    setGeneratingPix(true);
    setModalMsg(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/t/${encodeURIComponent(slug)}/admin/template/purchase`,
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ templateId: buyModal.id }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao gerar Pix no Mercado Pago.");
      }
      if (data.freeGranted) {
        setOwnedIds(data.ownedTemplateIds ?? [...ownedIds, buyModal.id]);
        setCurrentActive(buyModal.id);
        onTemplateActivated?.(buyModal.id);
        closeBuyModal();
        return;
      }
      setPixData(data.pix as TemplatePixState);
      setModalMsg({
        type: "info",
        text: "Pix gerado! Após pagar no seu banco, clique em 'Já paguei — Liberar Agora'.",
      });
    } catch (err) {
      setModalMsg({
        type: "error",
        text:
          err instanceof Error ? err.message : "Erro ao gerar cobrança Pix.",
      });
    } finally {
      setGeneratingPix(false);
    }
  }

  async function handleCheckTemplatePix() {
    if (!buyModal || !pixData) return;
    setCheckingPix(true);
    setModalMsg(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/t/${encodeURIComponent(
          slug
        )}/admin/template/purchase?paymentId=${encodeURIComponent(
          pixData.paymentId
        )}`,
        { headers, cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao verificar pagamento.");
      }
      if (data.granted) {
        setOwnedIds(data.ownedTemplateIds ?? [...ownedIds, buyModal.id]);
        setCurrentActive(buyModal.id);
        onTemplateActivated?.(buyModal.id);
        setFeedback({
          type: "success",
          text: `Pagamento confirmado! Template "${buyModal.name}" liberado e ativado na sua barbearia.`,
        });
        closeBuyModal();
      } else {
        setModalMsg({
          type: "info",
          text: "Pagamento ainda em processamento no Mercado Pago. Aguarde alguns segundos e clique novamente.",
        });
      }
    } catch (err) {
      setModalMsg({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Não foi possível verificar o pagamento.",
      });
    } finally {
      setCheckingPix(false);
    }
  }

  function handleCopyPix() {
    if (!pixData?.qrCode) return;
    navigator.clipboard?.writeText(pixData.qrCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const purchaseModalNode =
    buyModal && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeBuyModal();
            }}
          >
            <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg uppercase text-white">
                      Adquirir {buyModal.name}
                    </h4>
                    <p className="text-xs text-orange-400 font-bold">
                      Pagamento único: {formatPriceBRL(buyModal.priceCents)} •
                      Mercado Pago
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeBuyModal}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed">
                Liberação <strong>100% automática</strong> via Pix do Mercado
                Pago. Após o pagamento, o template fica seu para sempre e é
                ativado na hora na sua landing page.
              </p>

              {modalMsg && (
                <div
                  className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                    modalMsg.type === "error"
                      ? "border-red-500/40 bg-red-500/10 text-red-300"
                      : modalMsg.type === "success"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-sky-500/40 bg-sky-500/10 text-sky-300"
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{modalMsg.text}</span>
                </div>
              )}

              {!pixData ? (
                <button
                  type="button"
                  disabled={generatingPix}
                  onClick={handleGenerateTemplatePix}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition cursor-pointer"
                >
                  {generatingPix ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <QrCode className="w-4 h-4" />
                  )}
                  {generatingPix
                    ? "Gerando Pix..."
                    : `Gerar Pix Mercado Pago (${formatPriceBRL(
                        buyModal.priceCents
                      )})`}
                </button>
              ) : (
                <div className="space-y-4">
                  {pixData.qrCodeBase64 && (
                    <div className="bg-white p-3 rounded-2xl w-44 h-44 mx-auto flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`data:image/png;base64,${pixData.qrCodeBase64}`}
                        alt="QR Code Pix"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-zinc-400">
                      Pix Copia e Cola
                    </label>
                    <textarea
                      readOnly
                      rows={3}
                      value={pixData.qrCode}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-[11px] font-mono text-zinc-300"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={handleCopyPix}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs font-bold text-white hover:border-emerald-500/60 cursor-pointer"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                      {copied ? "Copiado!" : "Copiar Pix"}
                    </button>

                    <button
                      type="button"
                      disabled={checkingPix}
                      onClick={handleCheckTemplatePix}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                    >
                      {checkingPix ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      {checkingPix
                        ? "Verificando..."
                        : "Já paguei — Liberar Agora"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-orange-400" />
          <h3 className="text-sm font-bold text-white">
            Loja de Templates da Landing Page
          </h3>
        </div>
        <Link
          href={`/${slug}`}
          target="_blank"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-400 hover:underline"
        >
          Ver meu site
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      <p className="text-xs text-zinc-400 leading-relaxed">
        Deixe sua barbearia única! Escolha qualquer template já liberado abaixo
        ou adquira novos temas exclusivos via Mercado Pago (pagamento único com
        liberação automática).
      </p>

      {feedback && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
            feedback.type === "success"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/35 bg-red-500/10 text-red-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {LANDING_TEMPLATES.map((tpl) => {
          const isOwned = tpl.priceCents === 0 || ownedSet.has(tpl.id);
          const isActive = currentActive === tpl.id;
          return (
            <div
              key={tpl.id}
              className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition ${
                isActive
                  ? "border-orange-500 bg-orange-500/5"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              }`}
            >
              {/* Mini preview visual do template */}
              <div
                className="h-24 p-3 relative flex flex-col justify-between border-b border-zinc-800/80"
                style={{ backgroundColor: tpl.previewBg }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider text-zinc-950"
                    style={{ backgroundColor: tpl.previewAccent }}
                  >
                    {tpl.badge}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">
                    {tpl.id}
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div className="space-y-1">
                    <div
                      className="h-2 w-24 rounded-full"
                      style={{ backgroundColor: tpl.previewAccent }}
                    />
                    <div className="h-1.5 w-32 rounded-full bg-zinc-600/70" />
                  </div>
                  <div
                    className="w-9 h-9 rounded-lg border flex items-center justify-center"
                    style={{
                      backgroundColor: tpl.previewSecondary,
                      borderColor: `${tpl.previewAccent}80`,
                    }}
                  >
                    {tpl.id === "royal-gold" ? (
                      <Crown
                        className="w-4 h-4"
                        style={{ color: tpl.previewAccent }}
                      />
                    ) : tpl.id === "urban-street" ? (
                      <Flame
                        className="w-4 h-4"
                        style={{ color: tpl.previewAccent }}
                      />
                    ) : tpl.id === "minimal-studio" ? (
                      <LayoutTemplate
                        className="w-4 h-4"
                        style={{ color: tpl.previewAccent }}
                      />
                    ) : (
                      <Scissors
                        className="w-4 h-4"
                        style={{ color: tpl.previewAccent }}
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-extrabold text-white">
                      {tpl.name}
                    </h4>
                    <span className="text-xs font-extrabold text-orange-400 shrink-0">
                      {tpl.priceCents === 0
                        ? "Grátis"
                        : formatPriceBRL(tpl.priceCents)}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    {tpl.description}
                  </p>
                  <ul className="space-y-0.5 pt-1">
                    {tpl.highlights.map((h) => (
                      <li
                        key={h}
                        className="text-[10px] text-zinc-300 flex items-center gap-1.5"
                      >
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 space-y-2">
                  <Link
                    href={`/${SAAS_INFO.demoSlug}?previewTemplate=${encodeURIComponent(
                      tpl.id
                    )}${
                      accentColor
                        ? `&accent=${encodeURIComponent(accentColor)}`
                        : ""
                    }`}
                    target="_blank"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 py-2 text-xs font-bold text-zinc-200 hover:border-orange-500/50 hover:text-orange-300 transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Visualizar Preview
                  </Link>

                  {isActive ? (
                    <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 py-2 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Em Uso Agora
                    </div>
                  ) : isOwned ? (
                    <button
                      type="button"
                      disabled={activatingId === tpl.id}
                      onClick={() => handleActivate(tpl.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2 text-xs font-extrabold text-zinc-950 hover:bg-orange-400 transition cursor-pointer disabled:opacity-60"
                    >
                      {activatingId === tpl.id && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      Ativar Template
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openBuyModal(tpl)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-500/50 bg-orange-500/10 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-zinc-950 transition cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Comprar ({formatPriceBRL(tpl.priceCents)})
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {purchaseModalNode}
    </div>
  );
}
