"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  DollarSign,
  FileText,
  Handshake,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type {
  PartnerRecord,
  PartnerReferralRecord,
  ReferralStatus,
} from "@/lib/partners-store";

interface MasterPartnersPanelProps {
  getAuthHeaders: () => Promise<Record<string, string>>;
}

function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function parseBRLToCents(raw: string): number {
  const cleaned = raw.replace(/[^\d,.-]/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
}

const REF_STATUS: Record<ReferralStatus, { label: string; className: string }> = {
  pending: {
    label: "Em negociação",
    className: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  },
  closed: {
    label: "Venda fechada (A pagar)",
    className: "bg-sky-500/15 text-sky-300 border-sky-500/35",
  },
  paid: {
    label: "1º mês pago ao parceiro",
    className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  },
  refunded: {
    label: "Reembolsado / Estornado",
    className: "bg-red-500/15 text-red-300 border-red-500/35",
  },
};

export function MasterPartnersPanel({
  getAuthHeaders,
}: MasterPartnersPanelProps) {
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [referrals, setReferrals] = useState<PartnerReferralRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<"referrals" | "partners">("referrals");
  const [errorMsg, setErrorMsg] = useState("");

  // Modal novo parceiro
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);
  const [pName, setPName] = useState("");
  const [pEmail, setPEmail] = useState("");
  const [pPhone, setPPhone] = useState("");
  const [pPix, setPPix] = useState("");
  const [saving, setSaving] = useState(false);

  // Modal atualizar indicação (valor do 1º mês + status)
  const [editingRef, setEditingRef] = useState<PartnerReferralRecord | null>(
    null
  );
  const [refStatus, setRefStatus] = useState<ReferralStatus>("closed");
  const [refValueInput, setRefValueInput] = useState("49,90");
  const [refNotes, setRefNotes] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/master/partners", {
        headers,
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao carregar parceiros.");
      setPartners(Array.isArray(data.partners) ? data.partners : []);
      setReferrals(Array.isArray(data.referrals) ? data.referrals : []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao carregar parceiros."
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSavePartner(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/master/partners", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_partner",
          name: pName,
          email: pEmail,
          phone: pPhone,
          pixKey: pPix,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao salvar parceiro.");
      setPartnerModalOpen(false);
      setPName("");
      setPEmail("");
      setPPhone("");
      setPPix("");
      await loadData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao salvar parceiro."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateReferral(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRef) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/master/partners", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_referral",
          id: editingRef.id,
          status: refStatus,
          firstMonthValueCents: parseBRLToCents(refValueInput),
          notes: refNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao atualizar indicação.");
      setEditingRef(null);
      await loadData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao atualizar indicação."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(type: "partner" | "referral", id: string) {
    if (!window.confirm("Confirmar exclusão?")) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/master/partners?type=${type}&id=${encodeURIComponent(id)}`,
        { method: "DELETE", headers }
      );
      if (res.ok) await loadData();
    } catch {
      // ignore
    }
  }

  const toPayCents = referrals
    .filter((r) => r.status === "closed")
    .reduce((acc, r) => acc + r.firstMonthValueCents, 0);
  const paidCents = referrals
    .filter((r) => r.status === "paid")
    .reduce((acc, r) => acc + r.firstMonthValueCents, 0);
  const refundedCount = referrals.filter((r) => r.status === "refunded").length;

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
            Parceiros Ativos
          </p>
          <p className="font-display text-2xl text-white mt-0.5">
            {partners.length}
          </p>
        </div>
        <div className="rounded-2xl border border-sky-500/35 bg-zinc-950 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-sky-400 font-bold">
            A Pagar (1º Mês)
          </p>
          <p className="font-display text-2xl text-sky-300 mt-0.5">
            {formatBRL(toPayCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-500/35 bg-zinc-950 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
            Comissões Pagas
          </p>
          <p className="font-display text-2xl text-emerald-400 mt-0.5">
            {formatBRL(paidCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-red-500/30 bg-zinc-950 p-3.5">
          <p className="text-[10px] uppercase tracking-wider text-red-400 font-bold">
            Estornos (1º Mês)
          </p>
          <p className="font-display text-2xl text-red-300 mt-0.5">
            {refundedCount}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab("referrals")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              subTab === "referrals"
                ? "border-orange-500 bg-orange-500/15 text-orange-300"
                : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
            }`}
          >
            <Handshake className="w-3.5 h-3.5" />
            Indicações ({referrals.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("partners")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              subTab === "partners"
                ? "border-orange-500 bg-orange-500/15 text-orange-300"
                : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Parceiros ({partners.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/contratos"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:border-orange-500/50 transition"
          >
            <FileText className="w-3.5 h-3.5 text-orange-400" />
            Gerar Contratos
          </Link>
          <button
            type="button"
            onClick={() => setPartnerModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Parceiro
          </button>
          <button
            type="button"
            onClick={loadData}
            className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-10 text-center text-zinc-400 text-xs flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
          Carregando parceiros e indicações...
        </div>
      ) : subTab === "referrals" ? (
        referrals.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-center text-xs text-zinc-400">
            Nenhuma indicação recebida ainda. Compartilhe{" "}
            <Link href="/parceiros" className="text-orange-400 underline">
              /parceiros
            </Link>{" "}
            com seus parceiros!
          </div>
        ) : (
          <div className="space-y-2.5">
            {referrals.map((r) => {
              const partner = partners.find((p) => p.id === r.partnerId);
              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-white">
                        {r.barbershopName}
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          REF_STATUS[r.status].className
                        }`}
                      >
                        {REF_STATUS[r.status].label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Contato: <strong className="text-zinc-200">{r.contactName}</strong> •{" "}
                      {r.contactPhone}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Indicado por:{" "}
                      <strong className="text-orange-400">{r.partnerName}</strong>{" "}
                      ({r.referralCode})
                      {partner?.pixKey && (
                        <> • Pix: <span className="font-mono text-zinc-300">{partner.pixKey}</span></>
                      )}
                    </p>
                    {r.firstMonthValueCents > 0 && (
                      <p className="text-xs font-bold text-emerald-400">
                        Comissão (1º mês): {formatBRL(r.firstMonthValueCents)}
                      </p>
                    )}
                    {r.notes && (
                      <p className="text-[11px] text-zinc-500 italic">{r.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRef(r);
                        setRefStatus(r.status === "pending" ? "closed" : r.status);
                        setRefValueInput(
                          r.firstMonthValueCents > 0
                            ? (r.firstMonthValueCents / 100)
                                .toFixed(2)
                                .replace(".", ",")
                            : "49,90"
                        );
                        setRefNotes(r.notes || "");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-zinc-950 transition cursor-pointer"
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                      Atualizar Status
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete("referral", r.id)}
                      className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : partners.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-8 text-center text-xs text-zinc-400">
          Nenhum parceiro cadastrado ainda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {partners.map((p) => {
            const count = referrals.filter((r) => r.partnerId === p.id).length;
            return (
              <div
                key={p.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-white">{p.name}</h4>
                    <p className="text-xs text-zinc-400">
                      {p.phone} • {p.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg bg-orange-500/15 border border-orange-500/35 text-orange-300 text-[11px] font-mono font-bold">
                      {p.referralCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete("partner", p.id)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-zinc-300">
                  Chave Pix: <span className="font-mono text-emerald-400">{p.pixKey}</span>
                </p>
                <p className="text-[11px] text-zinc-500">
                  {count} {count === 1 ? "indicação" : "indicações"} • Termo aceito em{" "}
                  {new Date(p.contractAcceptedAt).toLocaleDateString("pt-BR")}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Novo Parceiro */}
      {partnerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSavePartner}
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-display text-lg uppercase text-white">
                Cadastrar Parceiro
              </h3>
              <button
                type="button"
                onClick={() => setPartnerModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Nome completo *"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
            />
            <input
              type="email"
              value={pEmail}
              onChange={(e) => setPEmail(e.target.value)}
              placeholder="E-mail"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
            />
            <input
              type="text"
              required
              value={pPhone}
              onChange={(e) => setPPhone(e.target.value)}
              placeholder="WhatsApp *"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
            />
            <input
              type="text"
              required
              value={pPix}
              onChange={(e) => setPPix(e.target.value)}
              placeholder="Chave Pix *"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPartnerModalOpen(false)}
                className="rounded-xl border border-zinc-800 px-4 py-2 text-xs font-bold text-zinc-400 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-extrabold uppercase text-zinc-950 cursor-pointer"
              >
                {saving ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Atualizar Status Indicação */}
      {editingRef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleUpdateReferral}
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="font-display text-lg uppercase text-white">
                  Status da Indicação
                </h3>
                <p className="text-xs text-orange-400">
                  {editingRef.barbershopName} • Parceiro: {editingRef.partnerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRef(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Situação
              </label>
              <select
                value={refStatus}
                onChange={(e) => setRefStatus(e.target.value as ReferralStatus)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white"
              >
                <option value="pending">Em negociação</option>
                <option value="closed">Venda fechada (1º mês a pagar)</option>
                <option value="paid">Comissão do 1º mês paga ao parceiro</option>
                <option value="refunded">
                  Cliente reembolsado no 1º mês (Estornar do parceiro)
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Valor do 1º Mês (R$)
              </label>
              <input
                type="text"
                value={refValueInput}
                onChange={(e) => setRefValueInput(e.target.value)}
                placeholder="49,90"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            {refStatus === "refunded" && (
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-[11px] text-red-200 flex items-start gap-2">
                <RotateCcw className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>
                  Conforme a cláusula de reembolso do Termo de Parceria, como o cliente cancelou dentro da garantia de 30 dias do 1º mês, a comissão desta indicação fica estornada.
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Observações
              </label>
              <textarea
                rows={2}
                value={refNotes}
                onChange={(e) => setRefNotes(e.target.value)}
                placeholder="Ex: Pix enviado dia 21/12 ou cliente reembolsado..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white resize-none"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingRef(null)}
                className="rounded-xl border border-zinc-800 px-4 py-2 text-xs font-bold text-zinc-400 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2 text-xs font-extrabold uppercase text-zinc-950 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
