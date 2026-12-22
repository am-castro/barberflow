"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  LifeBuoy,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import type { SupportTicketRecord } from "@/lib/tickets-store";

interface AdminTicketsTabProps {
  slug: string;
  getAuthHeaders: () => Promise<Record<string, string>>;
  onUnreadCountChange?: (count: number) => void;
}

async function compressTicketImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erro ao ler imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Arquivo de imagem inválido."));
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
        if (!ctx) return reject(new Error("Erro ao processar imagem."));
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

const STATUS_BADGE: Record<
  SupportTicketRecord["status"],
  { label: string; className: string }
> = {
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

export function AdminTicketsTab({
  slug,
  getAuthHeaders,
  onUnreadCountChange,
}: AdminTicketsTabProps) {
  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // New ticket modal
  const [newOpen, setNewOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [newText, setNewText] = useState("");
  const [newImage, setNewImage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState("");
  const [replyImage, setReplyImage] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  // Image lightbox
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  const newImgRef = useRef<HTMLInputElement | null>(null);
  const replyImgRef = useRef<HTMLInputElement | null>(null);

  const apiUrl = `/api/t/${encodeURIComponent(slug)}/admin/tickets`;

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(apiUrl, { headers, cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao carregar tickets.");
      const list: SupportTicketRecord[] = Array.isArray(data.tickets)
        ? data.tickets
        : [];
      setTickets(list);
      onUnreadCountChange?.(list.filter((t) => t.unreadByTenant).length);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao carregar tickets."
      );
    } finally {
      setLoading(false);
    }
  }, [apiUrl, getAuthHeaders, onUnreadCountChange]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const selectedTicket = tickets.find((t) => t.id === selectedId) ?? null;

  async function handleSelectTicket(ticket: SupportTicketRecord) {
    setSelectedId(ticket.id);
    if (ticket.unreadByTenant) {
      try {
        const headers = await getAuthHeaders();
        await fetch(apiUrl, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_read", ticketId: ticket.id }),
        });
        setTickets((prev) => {
          const next = prev.map((t) =>
            t.id === ticket.id ? { ...t, unreadByTenant: false } : t
          );
          onUnreadCountChange?.(next.filter((t) => t.unreadByTenant).length);
          return next;
        });
      } catch {
        // ignore
      }
    }
  }

  async function handlePickImage(
    file: File | undefined,
    setter: (b64: string) => void
  ) {
    if (!file) return;
    setErrorMsg("");
    try {
      const b64 = await compressTicketImage(file);
      setter(b64);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao processar imagem."
      );
    }
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          subject,
          text: newText,
          imageBase64: newImage || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao abrir ticket.");
      const created = data.ticket as SupportTicketRecord;
      setTickets((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setSubject("");
      setNewText("");
      setNewImage("");
      setNewOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Erro ao abrir ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTicket) return;
    if (!replyText.trim() && !replyImage) return;
    setSendingReply(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply",
          ticketId: selectedTicket.id,
          text: replyText,
          imageBase64: replyImage || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao enviar mensagem.");
      const updated = data.ticket as SupportTicketRecord;
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      setReplyText("");
      setReplyImage("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao enviar resposta."
      );
    } finally {
      setSendingReply(false);
    }
  }

  async function handleCloseTicket(ticketId: string) {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "close", ticketId }),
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

  return (
    <div className="space-y-4 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl uppercase tracking-wide text-white flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-orange-400" />
            Suporte &amp; Tickets
          </h2>
          <p className="text-xs text-zinc-400">
            Envie dúvidas, solicitações ou prints da tela direto para a equipe Navalhete.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadTickets}
            className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white transition cursor-pointer"
            title="Atualizar"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Ticket
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Conversa selecionada ou Lista */}
      {selectedTicket ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden flex flex-col">
          {/* Topo do chat */}
          <div className="p-4 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 bg-zinc-900/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white cursor-pointer"
                aria-label="Voltar para lista"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">
                  {selectedTicket.subject}
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Aberto em {formatDateTime(selectedTicket.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                  STATUS_BADGE[selectedTicket.status].className
                }`}
              >
                {STATUS_BADGE[selectedTicket.status].label}
              </span>
              {selectedTicket.status !== "closed" && (
                <button
                  type="button"
                  onClick={() => handleCloseTicket(selectedTicket.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:text-emerald-400 hover:border-emerald-500/40 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Encerrar
                </button>
              )}
            </div>
          </div>

          {/* Mensagens */}
          <div className="p-4 space-y-3 max-h-[55vh] overflow-y-auto">
            {selectedTicket.messages.map((msg) => {
              const isMe = msg.senderRole === "tenant";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isMe ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 space-y-2 ${
                      isMe
                        ? "bg-orange-500/15 border border-orange-500/35 text-zinc-100 rounded-br-sm"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-bl-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[10px]">
                      <span
                        className={`font-bold ${
                          isMe ? "text-orange-400" : "text-emerald-400"
                        }`}
                      >
                        {isMe ? "Você" : "Suporte Navalhete"}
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
                        onClick={() => setLightboxImg(msg.imageBase64 ?? null)}
                        className="block rounded-xl overflow-hidden border border-zinc-700/80 hover:border-orange-400 transition cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={msg.imageBase64}
                          alt="Anexo do ticket"
                          className="max-h-56 w-auto object-contain bg-black"
                        />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Composer de resposta */}
          <form
            onSubmit={handleSendReply}
            className="p-3 border-t border-zinc-800 bg-zinc-900/50 space-y-2"
          >
            {replyImage && (
              <div className="relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={replyImage}
                  alt="Prévia do anexo"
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
                ref={replyImgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handlePickImage(e.target.files?.[0], setReplyImage);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => replyImgRef.current?.click()}
                className="p-2.5 rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-orange-500/50 hover:text-orange-400 transition cursor-pointer shrink-0"
                title="Anexar imagem"
              >
                <ImagePlus className="w-4 h-4" />
              </button>

              <textarea
                rows={2}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Digite sua resposta..."
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none resize-none"
              />

              <button
                type="submit"
                disabled={sendingReply || (!replyText.trim() && !replyImage)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-40 transition cursor-pointer shrink-0"
              >
                {sendingReply ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Enviar
              </button>
            </div>
          </form>
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-10 text-center text-zinc-400 text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
          Carregando chamados...
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h3 className="font-display text-lg uppercase text-white">
            Nenhum ticket aberto ainda
          </h3>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Precisa de ajuda, quer sugerir uma melhoria ou enviar um print de algum ajuste? Abra um ticket e fale direto com a gente.
          </p>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Abrir Primeiro Ticket
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {tickets.map((t) => {
            const lastMsg = t.messages[t.messages.length - 1];
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTicket(t)}
                className={`w-full text-left rounded-2xl border p-4 transition cursor-pointer flex items-start justify-between gap-3 ${
                  t.unreadByTenant
                    ? "border-emerald-500/50 bg-emerald-500/[0.06]"
                    : "border-zinc-800 bg-zinc-950 hover:border-orange-500/40"
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {t.unreadByTenant && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    )}
                    <h3 className="text-sm font-bold text-white truncate">
                      {t.subject}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        STATUS_BADGE[t.status].className
                      }`}
                    >
                      {STATUS_BADGE[t.status].label}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 truncate">
                    {lastMsg?.text || (lastMsg?.imageBase64 ? "📷 Imagem anexada" : "")}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[11px] text-zinc-500">
                    {formatDateTime(t.updatedAt)}
                  </p>
                  <p className="text-[10px] text-zinc-500 mt-0.5">
                    {t.messages.length}{" "}
                    {t.messages.length === 1 ? "msg" : "msgs"}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Modal Novo Ticket */}
      {newOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
          <form
            onSubmit={handleCreateTicket}
            className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <h3 className="font-display text-lg uppercase tracking-wide text-white">
                Abrir Novo Ticket
              </h3>
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Assunto *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex: Dúvida sobre domínio próprio ou ajuste na agenda"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Mensagem *
              </label>
              <textarea
                rows={4}
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                placeholder="Descreva o que aconteceu ou o que você precisa..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-orange-500/60 focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-2">
              <input
                ref={newImgRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handlePickImage(e.target.files?.[0], setNewImage);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => newImgRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:border-orange-500/50 transition cursor-pointer"
              >
                <ImagePlus className="w-4 h-4 text-orange-400" />
                {newImage ? "Trocar imagem anexada" : "Anexar print / imagem (opcional)"}
              </button>

              {newImage && (
                <div className="relative inline-block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={newImage}
                    alt="Prévia"
                    className="h-24 w-auto rounded-xl border border-orange-500/40 object-contain bg-black"
                  />
                  <button
                    type="button"
                    onClick={() => setNewImage("")}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewOpen(false)}
                className="rounded-xl border border-zinc-800 px-4 py-2.5 text-xs font-bold text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Enviar Ticket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox de Imagem */}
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
