"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Loader2,
  Lock,
  MessageCircle,
  Palette,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { formatPriceBRL, SAAS_INFO } from "@/config/barbershop";
import {
  buildTemplatePurchaseMessage,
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

export function AdminTemplateStoreSection({
  slug,
  barbershopName,
  barbershopAddress,
  buyerEmail,
  accentColor,
  activeTemplateId = DEFAULT_TEMPLATE_ID,
  ownedTemplateIds = [DEFAULT_TEMPLATE_ID],
  getAuthHeaders,
  onTemplateActivated,
}: AdminTemplateStoreSectionProps) {
  const [currentActive, setCurrentActive] =
    useState<LandingTemplateId>(activeTemplateId);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [buyModal, setBuyModal] = useState<LandingTemplateItem | null>(null);
  const [copied, setCopied] = useState(false);

  const ownedSet = new Set<LandingTemplateId>([
    DEFAULT_TEMPLATE_ID,
    ...(ownedTemplateIds ?? []),
  ]);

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

  const purchaseMessage = buyModal
    ? buildTemplatePurchaseMessage({
        tenantSlug: slug,
        tenantName: barbershopName,
        tenantAddress: barbershopAddress,
        buyerEmail,
        template: buyModal,
      })
    : "";

  const purchaseWaUrl = buyModal
    ? `https://wa.me/55${SAAS_INFO.contactWhatsapp}?text=${encodeURIComponent(
        purchaseMessage
      )}`
    : "#";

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
        ou adquira novos temas exclusivos (pagamento único — depois de liberado,
        você pode alternar quando quiser).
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
                    <Sparkles
                      className="w-4 h-4"
                      style={{ color: tpl.previewAccent }}
                    />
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
                      onClick={() => setBuyModal(tpl)}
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

      {/* Modal de Compra via WhatsApp */}
      {buyModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-4 shadow-2xl animate-fade-in-up">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-display text-lg uppercase text-white">
                    Adquirir {buyModal.name}
                  </h4>
                  <p className="text-xs text-orange-400 font-bold">
                    {formatPriceBRL(buyModal.priceCents)} • Pagamento único via Pix
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBuyModal(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Envie o pedido abaixo no WhatsApp. Assim que o Pix for confirmado,
              o template será liberado automaticamente na sua conta para ativar
              quando quiser!
            </p>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-400">
                  Mensagem automática do pedido
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(purchaseMessage).catch(() => {});
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-orange-400 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
              <pre className="text-[11px] text-zinc-200 whitespace-pre-wrap font-sans leading-relaxed bg-zinc-950/80 rounded-lg p-2.5 border border-zinc-800/80">
                {purchaseMessage}
              </pre>
            </div>

            <a
              href={purchaseWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 px-4 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:brightness-110 transition"
            >
              <MessageCircle className="w-4 h-4" />
              Enviar Pedido no WhatsApp
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
