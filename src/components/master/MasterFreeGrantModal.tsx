"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Crown,
  Gift,
  Loader2,
  Palette,
  Sparkles,
  X,
} from "lucide-react";
import { SAAS_PLANS } from "@/config/barbershop";
import {
  DEFAULT_TEMPLATE_ID,
  LANDING_TEMPLATES,
  type LandingTemplateId,
} from "@/config/templates";
import type { TenantPlan, TenantRecord } from "@/lib/tenants-store";

interface MasterFreeGrantModalProps {
  tenant: TenantRecord;
  getAuthHeaders: () => Promise<Record<string, string>>;
  onClose: () => void;
  onUpdated: (updated: TenantRecord, message: string) => void;
}

export function MasterFreeGrantModal({
  tenant,
  getAuthHeaders,
  onClose,
  onUpdated,
}: MasterFreeGrantModalProps) {
  const [days, setDays] = useState<number>(30);
  const [reason, setReason] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [okMsg, setOkMsg] = useState("");

  const ownedSet = new Set<LandingTemplateId>([
    DEFAULT_TEMPLATE_ID,
    ...(tenant.ownedTemplateIds ?? []),
  ]);

  async function callGrant(
    key: string,
    payload: Record<string, unknown>
  ) {
    setBusyAction(key);
    setErr("");
    setOkMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/master/tenants/${encodeURIComponent(tenant.slug)}/grant-free`,
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao liberar cortesia.");
      setOkMsg(data.message || "Cortesia liberada com sucesso!");
      onUpdated(data.tenant as TenantRecord, data.message || "Cortesia liberada!");
    } catch (error) {
      setErr(
        error instanceof Error ? error.message : "Erro ao liberar item grátis."
      );
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-3xl border border-violet-500/40 bg-zinc-950 p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3.5">
          <div>
            <h3 className="font-display text-xl uppercase tracking-wide text-white flex items-center gap-2">
              <Gift className="w-5 h-5 text-violet-400" />
              Liberar Grátis • {tenant.name}
            </h3>
            <p className="text-xs text-zinc-400">
              Vencimento atual:{" "}
              <strong className="text-orange-400">
                {tenant.nextDueDate
                  ? tenant.nextDueDate.split("-").reverse().join("/")
                  : "Não definido"}
              </strong>{" "}
              • Plano: <strong className="text-white">{tenant.plan}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {err && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {err}
          </div>
        )}
        {okMsg && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{okMsg}</span>
          </div>
        )}

        {/* 1. Dias / Mensalidade Grátis */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            1. Liberar Dias / Mensalidade Grátis
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[
              { d: 7, label: "+7 dias" },
              { d: 30, label: "+30 dias (1 mês)" },
              { d: 90, label: "+90 dias (3 meses)" },
              { d: 365, label: "+1 ano" },
            ].map((opt) => (
              <button
                key={opt.d}
                type="button"
                onClick={() => setDays(opt.d)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  days === opt.d
                    ? "bg-emerald-500 text-zinc-950 border-emerald-500"
                    : "bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-emerald-500/50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min={1}
              max={3650}
              value={days}
              onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white font-bold"
              placeholder="Dias"
            />
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Motivo (ex: cortesia, parceria...)"
              className="col-span-2 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
            />
          </div>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              callGrant("days", { action: "free_days", days, reason })
            }
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
          >
            {busyAction === "days" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Gift className="w-4 h-4" />
            )}
            Liberar +{days} Dias Grátis
          </button>
        </div>

        {/* 2. Templates Grátis */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-violet-400 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              2. Liberar Templates Grátis
            </p>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() =>
                callGrant("all_tpl", {
                  action: "free_templates",
                  allTemplates: true,
                })
              }
              className="rounded-lg bg-violet-500/20 border border-violet-500/40 px-2.5 py-1 text-[11px] font-bold text-violet-200 hover:bg-violet-500 hover:text-zinc-950 transition cursor-pointer disabled:opacity-50"
            >
              {busyAction === "all_tpl" ? "Liberando..." : "Liberar TODOS"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {LANDING_TEMPLATES.map((tpl) => {
              const isOwned = tpl.priceCents === 0 || ownedSet.has(tpl.id);
              return (
                <div
                  key={tpl.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{tpl.name}</p>
                    <p className="text-[10px] text-zinc-500">{tpl.badge}</p>
                  </div>
                  {isOwned ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 shrink-0">
                      <Check className="w-3 h-3" />
                      Liberado
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        callGrant(`tpl_${tpl.id}`, {
                          action: "free_templates",
                          templateIds: [tpl.id],
                        })
                      }
                      className="rounded-lg bg-orange-500 px-2.5 py-1 text-[11px] font-extrabold text-zinc-950 hover:bg-orange-400 cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {busyAction === `tpl_${tpl.id}` ? "..." : "Liberar"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Upgrade de Plano Grátis */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5" />
            3. Alterar / Liberar Plano Grátis
          </p>
          <div className="grid grid-cols-3 gap-2">
            {SAAS_PLANS.map((p) => {
              const current = tenant.plan === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={current || busyAction !== null}
                  onClick={() =>
                    callGrant(`plan_${p.id}`, {
                      action: "free_plan",
                      plan: p.id as TenantPlan,
                    })
                  }
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition cursor-pointer ${
                    current
                      ? "border-orange-500 bg-orange-500/15 text-orange-300 cursor-default"
                      : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-orange-500/50 hover:text-white disabled:opacity-50"
                  }`}
                >
                  {p.name}
                  {current && (
                    <span className="block text-[9px] text-orange-400">
                      Atual
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
