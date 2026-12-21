"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Loader2,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import type { SupportTicketRecord, TicketStatus } from "@/lib/tickets-store";

interface MasterTicketsPanelProps {
  getAuthHeaders: () => Promise<Record<string, string>>;
  onUnreadCountChange?: (count: number) => void;
}

async function compressTicketImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erro ao ler imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const maxSide = 900;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Erro no canvas."));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

const STATUS_BADGE: Record<TicketStatus, { label: string; className: string }> = {
  open: {
    label: "Aberto",
    className: "bg-amber-500/15 text-amber-400 border-amber-500/35",
  },
  answered: {
    label: "Respondido",
    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/35",
  },
  closed: {
    label: "Fechado",
    className: "bg-zinc-800 text-zinc-400 border-zinc-700",
  },
};

export function MasterTicketsPanel({
  getAuthHeaders,
  onUnreadCountChange,
}: MasterTicketsPanelProps) {
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | TicketStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const [replyText, setReplyText] = useState("");
  const [replyImage, setReplyImage] = useState("");
  const [sending, setSending] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/master/tickets", {
        headers,
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao carregar tickets.");
      const list = Array.isArray(data.tickets)
        ? (data.tickets as SupportTicketRecord[])
        : [];
      setTickets(list);
      onUnreadCountChange?.(list.filter((t) => t.unreadByMaster).length);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao carregar tickets."
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, onUnreadCountChange]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const filtered =
    filter === "all" ? tickets : tickets.filter((t) => t.status === filter);
  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  async function handleSelect(ticket: SupportTicketRecord) {
    setSelectedId(ticket.id);
    if (ticket.unreadByMaster) {
      try {
        const headers = await getAuthHeaders();
        await fetch("/api/master/tickets", {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_read", ticketId: ticket.id }),
        });
        setTickets((prev) => {
          const next = prev.map((t) =>
            t.id === ticket.id ? { ...t, unreadByMaster: false } : t
          );
          onUnreadCountChange?.(next.filter((t) => t.unreadByMaster).length);
          return next;
        });
      } catch {
        // ignore
      }
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || (!replyText.trim() && !replyImage)) return;
    setSending(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/master/tickets", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply",
          ticketId: selected.id,
          text: replyText,
          imageBase64: replyImage || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao responder.");
      const updated = data.ticket as SupportTicketRecord;
      setTickets((prev) => {
        const next = prev.map((t) => (t.id === updated.id ? updated : t));
        onUnreadCountChange?.(next.filter((t) => t.unreadByMaster).length);
        return next;
      });
      setReplyText("");
      setReplyImage("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao enviar resposta."
      );
    } finally {
      setSending(false);
    }
  }

  async function handleChangeStatus(ticketId: string, status: TicketStatus) {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/master/tickets", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "status", ticketId, status }),
      });
      const data = await res.json();
      if (res.ok && data.ticket) {
        setTickets((prev) =>
          prev.map((t) => (t.id === ticketId ? data.ticket : t))
        );
      }
    } catch {
      // ignore
    }
  }

  async function handleDelete(ticketId: string) {
    if (!window.confirm("Excluir este ticket permanentemente?")) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/master/tickets?id=${encodeURIComponent(ticketId)}`,
        { method: "DELETE", headers }
      );
      if (res.ok) {
        setTickets((prev) => {
          const next = prev.filter((t) => t.id !== ticketId);
          onUnreadCountChange?.(next.filter((t) => t.unreadByMaster).length);
          return next;
        });
        if (selectedId === ticketId) setSelectedId(null);
      }
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              ["all", `Todos (${tickets.length})`],
              ["open", `Abertos (${tickets.filter((t) => t.status === "open").length})`],
              ["answered", `Respondidos (${tickets.filter((t) => t.status === "answered").length})`],
              ["closed", `Fechados (${tickets.filter((t) => t.status === "closed").length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                filter === key
                  ? "border-orange-500 bg-orange-500/15 text-orange-300"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={loadTickets}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Layout estilo Chat (Lista à esquerda + Conversa à direita) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[520px]">
        {/* Lista de Tickets */}
        <div
          className={`lg:col-span-4 rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden flex flex-col ${
            selected ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900/50 text-xs font-bold uppercase tracking-wider text-zinc-400">
            Conversas de Suporte
          </div>
          <div className="divide-y divide-zinc-800/80 overflow-y-auto flex-1 max-h-[62vh]">
            {loading ? (
              <div className="p-8 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
                Carregando...
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                Nenhum ticket encontrado neste filtro.
              </div>
            ) : (
              filtered.map((t) => {
                const lastMsg = t.messages[t.messages.length - 1];
                const isSelected = t.id === selectedId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelect(t)}
                    className={`w-full text-left p-3.5 transition cursor-pointer space-y-1 ${
                      isSelected
                        ? "bg-orange-500/10 border-l-2 border-l-orange-500"
                        : t.unreadByMaster
                          ? "bg-amber-500/[0.06] hover:bg-zinc-900/80"
                          : "hover:bg-zinc-900/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-400 truncate flex items-center gap-1.5">
                        {t.unreadByMaster && (
                          <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                        )}
                        {t.barbershopName}
                      </span>
                      <span className="text-[10px] text-zinc-500 shrink-0">
                        {formatDateTime(t.updatedAt)}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-white truncate">
                      {t.subject}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] text-zinc-400 truncate">
                        {lastMsg?.text ||
                          (lastMsg?.imageBase64 ? "📷 Imagem anexada" : "")}
                      </p>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase border shrink-0 ${
                          STATUS_BADGE[t.status].className
                        }`}
                      >
                        {STATUS_BADGE[t.status].label}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Painel de Chat */}
        <div
          className={`lg:col-span-8 rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden flex flex-col ${
            selected ? "flex" : "hidden lg:flex"
          }`}
        >
          {selected ? (
            <>
              <div className="p-4 border-b border-zinc-800 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="lg:hidden p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold uppercase text-orange-400">
                        {selected.barbershopName}
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        /{selected.slug}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white truncate">
                      {selected.subject}
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      {selected.openedByEmail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {selected.status !== "closed" ? (
                    <button
                      type="button"
                      onClick={() => handleChangeStatus(selected.id, "closed")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Fechar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleChangeStatus(selected.id, "open")}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reabrir
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(selected.id)}
                    className="p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-red-400 cursor-pointer"
                    title="Excluir ticket"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 space-y-3 flex-1 overflow-y-auto max-h-[50vh]">
                {selected.messages.map((msg) => {
                  const isMaster = msg.senderRole === "master";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMaster ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 space-y-2 ${
                          isMaster
                            ? "bg-orange-500/15 border border-orange-500/35 text-zinc-100 rounded-br-sm"
                            : "bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-bl-sm"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 text-[10px]">
                          <span
                            className={`font-bold ${
                              isMaster ? "text-orange-400" : "text-sky-400"
                            }`}
                          >
                            {isMaster ? "Você (Master)" : msg.senderName}
                          </span>
                          <span className="text-zinc-500">
                            {formatDateTime(msg.createdAt)}
                          </span>
                        </div>
                        {msg.text && (
                          <p className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                            {msg.text}
                          </p>
                        )}
                        {msg.imageBase64 && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxImg(msg.imageBase64 ?? null)
                            }
                            className="block rounded-xl overflow-hidden border border-zinc-700 hover:border-orange-400 transition cursor-pointer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={msg.imageBase64}
                              alt="Anexo do cliente"
                              className="max-h-60 w-auto object-contain bg-black"
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendReply}
                className="p-3 border-t border-zinc-800 bg-zinc-900/50 space-y-2"
              >
                {replyImage && (
                  <div className="relative inline-block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={replyImage}
                      alt="Prévia"
                      className="h-20 w-auto rounded-lg border border-orange-500/40 object-contain bg-black"
                    />
                    <button
                      type="button"
                      onClick={() => setReplyImage("")}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <input
                    ref={imgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      try {
                        setReplyImage(await compressTicketImage(file));
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : "Erro na imagem."
                        );
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => imgInputRef.current?.click()}
                    className="p-2.5 rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-orange-500/50 hover:text-orange-400 transition cursor-pointer shrink-0"
                    title="Anexar imagem"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>

                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Responder para a barbearia..."
                    className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none resize-none"
                  />

                  <button
                    type="submit"
                    disabled={sending || (!replyText.trim() && !replyImage)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Enviar
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-2 text-zinc-500">
              <MessageSquare className="w-10 h-10 text-zinc-700" />
              <p className="text-sm font-semibold text-zinc-400">
                Selecione um ticket ao lado
              </p>
              <p className="text-xs max-w-xs">
                Veja mensagens e imagens enviadas pelas barbearias e responda direto por aqui.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-zinc-900 border border-zinc-700 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImg}
            alt="Imagem ampliada"
            className="max-h-[88vh] max-w-full rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
