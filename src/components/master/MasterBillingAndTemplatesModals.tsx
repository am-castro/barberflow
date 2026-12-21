"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardPaste,
  CreditCard,
  Loader2,
  Palette,
  Plus,
  X,
} from "lucide-react";
import { formatPriceBRL } from "@/config/barbershop";
import {
  parseTemplatePurchaseMessage,
  type ParsedTemplatePurchase,
} from "@/config/templates";
import type { TenantRecord } from "@/lib/tenants-store";

const PLAN_DEFAULT_CENTS: Record<string, number> = {
  essencial: 4900,
  profissional: 8900,
  multi: 14900,
};

interface PaymentsModalProps {
  tenant: TenantRecord;
  getAuthHeaders: () => Promise<Record<string, string>>;
  onClose: () => void;
  onUpdated: (updated: TenantRecord) => void;
}

export function MasterPaymentsModal({
  tenant,
  getAuthHeaders,
  onClose,
  onUpdated,
}: PaymentsModalProps) {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
  const defaultPrice = ((PLAN_DEFAULT_CENTS[tenant.plan] ?? 8900) / 100)
    .toFixed(2)
    .replace(".", ",");

  const [monthRef, setMonthRef] = useState(defaultMonth);
  const [amountInput, setAmountInput] = useState(defaultPrice);
  const [method, setMethod] = useState("Pix");
  const [notes, setNotes] = useState("");
  const [advanceDue, setAdvanceDue] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr("");
    try {
      const parsedAmount = Number(amountInput.replace(",", "."));
      const amountCents = Number.isFinite(parsedAmount)
        ? Math.round(parsedAmount * 100)
        : 0;
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/master/tenants/${encodeURIComponent(tenant.slug)}/payments`,
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            monthRef,
            amountCents,
            method,
            notes,
            advanceNextDueDate: advanceDue,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao registrar pagamento.");
      onUpdated(data.tenant as TenantRecord);
      setNotes("");
    } catch (error) {
      setErr(
        error instanceof Error ? error.message : "Erro ao salvar pagamento."
      );
    } finally {
      setSaving(false);
    }
  }

  const history = tenant.paymentHistory ?? [];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3.5">
          <div>
            <h3 className="font-display text-xl uppercase tracking-wide text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-orange-400" />
              Pagamentos • {tenant.name}
            </h3>
            <p className="text-xs text-zinc-400">
              Próximo vencimento:{" "}
              <strong className="text-orange-400">
                {tenant.nextDueDate
                  ? tenant.nextDueDate.split("-").reverse().join("/")
                  : "Não definido"}
              </strong>{" "}
              • Plano {tenant.plan}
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

        <form
          onSubmit={handleRecordPayment}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-orange-400">
            Registrar Novo Pagamento
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Mês Ref.</label>
              <input
                type="month"
                required
                value={monthRef}
                onChange={(e) => setMonthRef(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Valor (R$)</label>
              <input
                type="text"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Forma</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
              >
                <option value="Pix">Pix</option>
                <option value="Cartão">Cartão</option>
                <option value="Dinheiro">Dinheiro</option>
                <option value="Transferência">Transferência</option>
              </select>
            </div>
          </div>

          <input
            type="text"
            placeholder="Observação (opcional, ex: Pix confirmado às 14h)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white"
          />

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={advanceDue}
              onChange={(e) => setAdvanceDue(e.target.checked)}
              className="accent-orange-500"
            />
            Avançar próximo vencimento automaticamente (+1 mês)
          </label>

          {err && <p className="text-xs text-red-400">{err}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 transition cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Confirmar Pagamento
          </button>
        </form>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Histórico de Mensalidades ({history.length})
          </p>
          {history.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-4 rounded-xl border border-dashed border-zinc-800">
              Nenhum pagamento registrado ainda.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {history.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-white">
                      Mês {p.monthRef} •{" "}
                      <span className="text-emerald-400">
                        {formatPriceBRL(p.amountCents)}
                      </span>
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      {p.method} • Pago em{" "}
                      {new Date(p.paidAt).toLocaleDateString("pt-BR")}
                      {p.notes ? ` • ${p.notes}` : ""}
                    </p>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface TemplateReleaseModalProps {
  getAuthHeaders: () => Promise<Record<string, string>>;
  onClose: () => void;
  onGranted: (updated: TenantRecord, templateName: string) => void;
}

export function MasterTemplateReleaseModal({
  getAuthHeaders,
  onClose,
  onGranted,
}: TemplateReleaseModalProps) {
  const [rawText, setRawText] = useState("");
  const [parsed, setParsed] = useState<ParsedTemplatePurchase | null>(null);
  const [activateNow, setActivateNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  function handleParse(text: string) {
    setRawText(text);
    setErrorMsg("");
    if (!text.trim()) {
      setParsed(null);
      return;
    }
    setParsed(parseTemplatePurchaseMessage(text));
  }

  async function handleConfirmRelease() {
    if (!parsed?.ok || !parsed.slug || !parsed.templateId || !parsed.template) {
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/master/tenants/${encodeURIComponent(parsed.slug)}/templates`,
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({
            templateId: parsed.templateId,
            activateNow,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao liberar template.");
      onGranted(data.tenant as TenantRecord, parsed.template.name);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao liberar template."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-4 my-8">
        <div className="flex items-start justify-between gap-2 border-b border-zinc-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-xl uppercase tracking-wide text-white">
                Liberar Template (Leitor WhatsApp)
              </h3>
              <p className="text-xs text-zinc-400">
                Cole a mensagem de pedido enviada pelo cliente após confirmar o Pix.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
            <ClipboardPaste className="w-3.5 h-3.5 text-orange-400" />
            Mensagem do cliente (WhatsApp)
          </label>
          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => handleParse(e.target.value)}
            placeholder={`*PEDIDO DE TEMPLATE — NAVALHETE* 🎨\nBarbearia: ...\nSlug: barbearia-prime\nTemplate ID: royal-gold\nValor: R$ 79,90`}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-xs text-white font-mono placeholder:text-zinc-500 focus:border-orange-500 focus:outline-none"
          />
        </div>

        {parsed && !parsed.ok && (
          <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-300">
            {parsed.error}
          </div>
        )}

        {parsed?.ok && parsed.template && (
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2 text-xs">
            <p className="text-emerald-300 font-bold flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              Pedido reconhecido automaticamente!
            </p>
            <div className="grid grid-cols-2 gap-2 text-zinc-200 pt-1">
              <div>
                <span className="text-zinc-400 block text-[10px] uppercase">
                  Barbearia
                </span>
                <strong>{parsed.tenantName}</strong>{" "}
                <span className="font-mono text-orange-400">/{parsed.slug}</span>
              </div>
              <div>
                <span className="text-zinc-400 block text-[10px] uppercase">
                  Template
                </span>
                <strong>{parsed.template.name}</strong> ({parsed.priceText})
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-200 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={activateNow}
                onChange={(e) => setActivateNow(e.target.checked)}
                className="accent-orange-500"
              />
              Já ativar este template agora (opcional — o cliente também pode ativar quando quiser)
            </label>
          </div>
        )}

        {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!parsed?.ok || submitting}
            onClick={handleConfirmRelease}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Confirmar Liberação
          </button>
        </div>
      </div>
    </div>
  );
}
