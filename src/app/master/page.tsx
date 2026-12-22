"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CalendarClock,
  Check,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  Handshake,
  Loader2,
  LogOut,
  MailPlus,
  MessageSquare,
  Palette,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Scissors,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { SAAS_INFO, SAAS_PLANS } from "@/config/barbershop";
import { LANDING_TEMPLATES, type LandingTemplateId } from "@/config/templates";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  MasterPaymentsModal,
  MasterTemplateReleaseModal,
} from "@/components/master/MasterBillingAndTemplatesModals";
import { MasterFreeGrantModal } from "@/components/master/MasterFreeGrantModal";
import { MasterPartnersPanel } from "@/components/master/MasterPartnersPanel";
import { MasterTicketsPanel } from "@/components/master/MasterTicketsPanel";
import { createGoogleProvider, getClientAuth } from "@/lib/firebase-client";
import { formatPhoneInput } from "@/lib/phone";
import { getFortalezaNow } from "@/lib/schedule";
import type { TenantPlan, TenantRecord } from "@/lib/tenants-store";

async function compressLogoToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erro ao ler arquivo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const maxSide = 512;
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
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function slugifyName(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

interface TenantFormState {
  isEdit: boolean;
  slug: string;
  name: string;
  tagline: string;
  mission: string;
  address: string;
  addressShort: string;
  mapsUrl: string;
  whatsappPhone: string;
  plan: TenantPlan;
  active: boolean;
  accentColor: string;
  logoBase64: string;
  adminEmails: string[];
  newEmailInput: string;
  billingDay: number;
  nextDueDate: string;
  ownedTemplateIds: LandingTemplateId[];
}

const EMPTY_FORM: TenantFormState = {
  isEdit: false,
  slug: "",
  name: "",
  tagline: "Corte, barba e estilo com atendimento premium.",
  mission:
    "Somos especialistas em corte e barba, do clássico ao moderno (Fade), oferecendo ambiente exclusivo e atendimento focado na sua melhor experiência.",
  address: "",
  addressShort: "",
  mapsUrl: "",
  whatsappPhone: "",
  plan: "profissional",
  active: true,
  accentColor: "#f97316",
  logoBase64: "",
  adminEmails: [],
  newEmailInput: "",
  billingDay: 10,
  nextDueDate: "",
  ownedTemplateIds: ["classic-dark"],
};

function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T12:00:00Z`).getTime();
  const b = new Date(`${toIso}T12:00:00Z`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export default function MasterAdminPage() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const authRef = useRef<Auth | null>(null);

  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [accessError, setAccessError] = useState("");
  const [actionMsg, setActionMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive" | "due_soon" | "overdue"
  >("all");
  const [modal, setModal] = useState<TenantFormState | null>(null);
  const [paymentsModalTenant, setPaymentsModalTenant] =
    useState<TenantRecord | null>(null);
  const [freeGrantTenant, setFreeGrantTenant] = useState<TenantRecord | null>(
    null
  );
  const [templateReleaseOpen, setTemplateReleaseOpen] = useState(false);
  const [masterSection, setMasterSection] = useState<
    "tenants" | "tickets" | "partners"
  >("tenants");
  const [unreadTicketsCount, setUnreadTicketsCount] = useState(0);
  const [todayIso, setTodayIso] = useState("");

  useEffect(() => {
    setTodayIso(getFortalezaNow().dateStr);
  }, []);
  const [savingModal, setSavingModal] = useState(false);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const auth = await getClientAuth();
    const user = auth?.currentUser;
    if (!user) return {};
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }, []);

  const loadTenants = useCallback(async () => {
    setLoading(true);
    setAccessError("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/master/tenants", {
        headers,
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setAccessError(data.error || "Acesso negado.");
        setTenants([]);
        return;
      }
      setTenants(Array.isArray(data.tenants) ? data.tenants : []);
    } catch (err) {
      setAccessError(
        err instanceof Error ? err.message : "Erro ao carregar barbearias."
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    getClientAuth().then((auth) => {
      authRef.current = auth;
      if (!auth) {
        setAuthReady(true);
        return;
      }
      getRedirectResult(auth).catch(() => {});
      unsub = onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        setAuthReady(true);
        if (user) {
          loadTenants();
        } else {
          setTenants([]);
          setAccessError("");
        }
      });
    });
    return () => {
      if (unsub) unsub();
    };
  }, [loadTenants]);

  function handleGoogleLogin(useRedirect = false) {
    const auth = authRef.current;
    if (!auth) {
      setAccessError("Autenticação ainda carregando. Tente novamente em 1 segundo.");
      return;
    }
    setSigningIn(true);
    setAccessError("");
    const provider = createGoogleProvider();

    if (useRedirect) {
      signInWithRedirect(auth, provider).catch((err) => {
        setAccessError(
          err instanceof Error ? err.message : "Falha ao redirecionar para o Google."
        );
        setSigningIn(false);
      });
      return;
    }

    // Tenta popup sincronamente; se o navegador bloquear popup, faz fallback same-origin via redirect
    signInWithPopup(auth, provider)
      .catch((popupErr) => {
        const code =
          typeof popupErr === "object" && popupErr && "code" in popupErr
            ? String((popupErr as { code?: string }).code)
            : "";
        if (code === "auth/popup-closed-by-user") {
          return;
        }
        if (
          code === "auth/popup-blocked" ||
          code === "auth/operation-not-supported-in-this-environment" ||
          code === "auth/cancelled-popup-request"
        ) {
          signInWithRedirect(auth, provider).catch((err) => {
            setAccessError(
              err instanceof Error
                ? err.message
                : "Falha ao redirecionar para o Google."
            );
            setSigningIn(false);
          });
          return;
        }
        setAccessError(
          popupErr instanceof Error
            ? popupErr.message
            : "Falha ao entrar com Google."
        );
      })
      .finally(() => {
        setSigningIn(false);
      });
  }

  async function handleLogout() {
    const auth = await getClientAuth();
    if (auth) await signOut(auth);
  }

  function openCreateModal() {
    setModal({ ...EMPTY_FORM });
  }

  function openEditModal(t: TenantRecord) {
    setModal({
      isEdit: true,
      slug: t.slug,
      name: t.name,
      tagline: t.tagline,
      mission: t.mission,
      address: t.address,
      addressShort: t.addressShort,
      mapsUrl: t.mapsUrl,
      whatsappPhone: "",
      plan: t.plan,
      active: t.active,
      accentColor: t.accentColor || "#f97316",
      logoBase64: t.logoUrl || "",
      adminEmails: [...(t.adminEmails ?? [])],
      newEmailInput: "",
      billingDay: t.billingDay ?? 10,
      nextDueDate: t.nextDueDate ?? "",
      ownedTemplateIds: t.ownedTemplateIds?.length
        ? [...t.ownedTemplateIds]
        : ["classic-dark"],
    });
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !modal) return;
    try {
      const b64 = await compressLogoToBase64(file);
      setModal({ ...modal, logoBase64: b64 });
    } catch {
      setActionMsg({ type: "error", text: "Não foi possível processar a imagem." });
    }
  }

  function handleAddEmailChip() {
    if (!modal) return;
    const email = modal.newEmailInput.trim().toLowerCase();
    if (!email || !email.includes("@")) return;
    if (modal.adminEmails.includes(email)) {
      setModal({ ...modal, newEmailInput: "" });
      return;
    }
    setModal({
      ...modal,
      adminEmails: [...modal.adminEmails, email],
      newEmailInput: "",
    });
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    if (!modal) return;
    setSavingModal(true);
    setActionMsg(null);
    try {
      const headers = await getAuthHeaders();
      const pendingEmail = modal.newEmailInput.trim().toLowerCase();
      const finalEmails =
        pendingEmail && pendingEmail.includes("@") && !modal.adminEmails.includes(pendingEmail)
          ? [...modal.adminEmails, pendingEmail]
          : modal.adminEmails;

      const payload = {
        slug: modal.slug.trim(),
        name: modal.name.trim(),
        tagline: modal.tagline.trim(),
        mission: modal.mission.trim(),
        address: modal.address.trim(),
        addressShort: modal.addressShort.trim() || modal.address.trim(),
        mapsUrl: modal.mapsUrl.trim(),
        whatsappPhone: modal.whatsappPhone.replace(/\D/g, ""),
        plan: modal.plan,
        active: modal.active,
        accentColor: modal.accentColor,
        logoUrl: modal.logoBase64,
        adminEmails: finalEmails,
        billingDay: modal.billingDay,
        ...(modal.nextDueDate ? { nextDueDate: modal.nextDueDate } : {}),
        ownedTemplateIds: modal.ownedTemplateIds,
      };

      const url = modal.isEdit
        ? `/api/master/tenants/${encodeURIComponent(modal.slug)}`
        : "/api/master/tenants";
      const method = modal.isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao salvar barbearia.");
      }

      setActionMsg({
        type: "success",
        text: modal.isEdit
          ? `Barbearia "${data.tenant.name}" atualizada!`
          : `Barbearia "${data.tenant.name}" criada em /${data.tenant.slug}!`,
      });
      setModal(null);
      await loadTenants();
    } catch (err) {
      setActionMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao salvar.",
      });
    } finally {
      setSavingModal(false);
    }
  }

  async function handleToggleActive(t: TenantRecord) {
    setTogglingSlug(t.slug);
    setActionMsg(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/master/tenants/${encodeURIComponent(t.slug)}`,
        {
          method: "PATCH",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ active: !t.active }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao alterar status.");
      setTenants((prev) =>
        prev.map((item) => (item.slug === t.slug ? data.tenant : item))
      );
      setActionMsg({
        type: "success",
        text: data.tenant.active
          ? `Barbearia "${t.name}" ativada.`
          : `Barbearia "${t.name}" desativada.`,
      });
    } catch (err) {
      setActionMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao alterar status.",
      });
    } finally {
      setTogglingSlug(null);
    }
  }

  async function handleDelete(slug: string) {
    setActionMsg(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/master/tenants/${encodeURIComponent(slug)}`,
        { method: "DELETE", headers }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao excluir.");
      setConfirmDeleteSlug(null);
      setTenants((prev) => prev.filter((item) => item.slug !== slug));
      setActionMsg({ type: "success", text: `Barbearia /${slug} removida.` });
    } catch (err) {
      setActionMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao excluir.",
      });
    }
  }

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      const diff =
        todayIso && t.nextDueDate
          ? daysBetweenIso(todayIso, t.nextDueDate)
          : null;
      if (statusFilter === "active" && !t.active) return false;
      if (statusFilter === "inactive" && t.active) return false;
      if (statusFilter === "overdue" && !(t.active && diff !== null && diff < 0))
        return false;
      if (
        statusFilter === "due_soon" &&
        !(t.active && diff !== null && diff >= 0 && diff <= 5)
      )
        return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.adminEmails.some((e) => e.toLowerCase().includes(q))
      );
    });
  }, [tenants, search, statusFilter, todayIso]);

  const stats = useMemo(() => {
    const activeList = tenants.filter((t) => t.active);
    let overdueCount = 0;
    let dueSoonCount = 0;
    for (const t of activeList) {
      if (todayIso && t.nextDueDate) {
        const diff = daysBetweenIso(todayIso, t.nextDueDate);
        if (diff < 0) overdueCount++;
        else if (diff <= 5) dueSoonCount++;
      }
    }
    const planPriceMap: Record<string, number> = {
      essencial: 49,
      profissional: 89,
      multi: 149,
    };
    const mrr = activeList.reduce(
      (sum, t) => sum + (planPriceMap[t.plan] ?? 89),
      0
    );
    return {
      total: tenants.length,
      active: activeList.length,
      inactive: tenants.length - activeList.length,
      overdue: overdueCount,
      dueSoon: dueSoonCount,
      mrr,
    };
  }, [tenants, todayIso]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
        Carregando painel master...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] p-4">
        <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-950 p-7 space-y-6 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl uppercase tracking-wide text-white">
              Painel Master • {SAAS_INFO.name}
            </h1>
            <p className="text-xs text-zinc-400">
              Acesso exclusivo do administrador da plataforma para criar, editar e
              desativar barbearias.
            </p>
          </div>
          {accessError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              {accessError}
            </div>
          )}
          <button
            type="button"
            onClick={() => handleGoogleLogin(false)}
            disabled={signingIn}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-3.5 text-sm font-extrabold text-zinc-950 hover:bg-orange-400 transition cursor-pointer disabled:opacity-60"
          >
            {signingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            Entrar com Conta Google
          </button>
          <button
            type="button"
            onClick={() => handleGoogleLogin(true)}
            disabled={signingIn}
            className="w-full text-[11px] text-zinc-400 hover:text-orange-400 underline underline-offset-2 transition cursor-pointer"
          >
            Popup bloqueado? Entrar na mesma aba
          </button>
          <Link
            href="/"
            className="inline-block text-xs text-zinc-500 hover:text-zinc-300 transition"
          >
            ← Voltar para a página inicial
          </Link>
        </div>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] p-4">
        <div className="w-full max-w-md rounded-3xl border border-red-500/30 bg-zinc-950 p-7 space-y-5 text-center">
          <ShieldAlert className="w-12 h-12 text-red-400 mx-auto" />
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl uppercase text-white">
              Acesso Restrito
            </h1>
            <p className="text-xs text-red-300">{accessError}</p>
            <p className="text-[11px] text-zinc-500">
              Logado como: {firebaseUser.email}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Trocar Conta
            </button>
            <Link
              href="/"
              className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-zinc-950"
            >
              Ir para Início
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-zinc-100 pb-16">
      {/* Topbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-9 h-9 rounded-xl overflow-hidden border border-orange-500/40 bg-black flex items-center justify-center shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-navalhete.jpg"
                alt={SAAS_INFO.name}
                className="w-full h-full object-cover"
              />
            </Link>
            <div>
              <h1 className="font-display text-lg uppercase tracking-wide text-white leading-none">
                {SAAS_INFO.name} • Master
              </h1>
              <p className="text-[11px] text-zinc-400 truncate max-w-[200px] sm:max-w-none">
                {firebaseUser.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setTemplateReleaseOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/15 px-3 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-zinc-950 transition cursor-pointer"
            >
              <Palette className="w-4 h-4" />
              <span className="hidden sm:inline">Liberar Template</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold text-zinc-950 hover:bg-orange-400 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nova Barbearia
            </button>
            <button
              type="button"
              onClick={loadTenants}
              title="Atualizar"
              className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-red-400 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Navegação principal do Master */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/90 pb-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setMasterSection("tenants")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider border transition cursor-pointer ${
                masterSection === "tenants"
                  ? "border-orange-500 bg-orange-500 text-zinc-950"
                  : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-orange-500/40"
              }`}
            >
              <Building2 className="w-4 h-4" />
              Barbearias ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setMasterSection("tickets")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider border transition cursor-pointer ${
                masterSection === "tickets"
                  ? "border-orange-500 bg-orange-500 text-zinc-950"
                  : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-orange-500/40"
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Tickets (Chat)
              {unreadTicketsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-red-500 text-white">
                  {unreadTicketsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMasterSection("partners")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider border transition cursor-pointer ${
                masterSection === "partners"
                  ? "border-orange-500 bg-orange-500 text-zinc-950"
                  : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-orange-500/40"
              }`}
            >
              <Handshake className="w-4 h-4" />
              Parceiros
            </button>
          </div>

          <Link
            href="/contratos"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:border-orange-500/50 hover:text-orange-300 transition"
          >
            <FileText className="w-4 h-4 text-orange-400" />
            Contratos &amp; Termos
          </Link>
        </div>

        {masterSection === "tickets" && (
          <MasterTicketsPanel
            getAuthHeaders={getAuthHeaders}
            onUnreadCountChange={setUnreadTicketsCount}
          />
        )}

        {masterSection === "partners" && (
          <MasterPartnersPanel getAuthHeaders={getAuthHeaders} />
        )}

        {masterSection === "tenants" && (
          <>
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
              Ativas / Total
            </p>
            <p className="font-display text-3xl text-white mt-1">
              {stats.active}
              <span className="text-lg text-zinc-500">/{stats.total}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setStatusFilter((f) => (f === "due_soon" ? "all" : "due_soon"))
            }
            className="text-left rounded-2xl border border-amber-500/30 bg-zinc-950 p-4 hover:border-amber-400 transition cursor-pointer"
          >
            <p className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold flex items-center gap-1">
              <CalendarClock className="w-3.5 h-3.5" />
              Vencendo (≤5d)
            </p>
            <p className="font-display text-3xl text-amber-400 mt-1">
              {stats.dueSoon}
            </p>
          </button>
          <button
            type="button"
            onClick={() =>
              setStatusFilter((f) => (f === "overdue" ? "all" : "overdue"))
            }
            className="text-left rounded-2xl border border-red-500/35 bg-zinc-950 p-4 hover:border-red-400 transition cursor-pointer"
          >
            <p className="text-[11px] uppercase tracking-wider text-red-400 font-semibold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Vencidas
            </p>
            <p className="font-display text-3xl text-red-400 mt-1">
              {stats.overdue}
            </p>
          </button>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
              Desativadas
            </p>
            <p className="font-display text-3xl text-zinc-400 mt-1">
              {stats.inactive}
            </p>
          </div>
          <div className="rounded-2xl border border-orange-500/30 bg-zinc-950 p-4 col-span-2 lg:col-span-1">
            <p className="text-[11px] uppercase tracking-wider text-orange-400 font-semibold">
              MRR Estimado
            </p>
            <p className="font-display text-3xl text-orange-400 mt-1">
              R$ {stats.mrr}
            </p>
          </div>
        </div>

        {actionMsg && (
          <div
            className={`rounded-2xl border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 ${
              actionMsg.type === "success"
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/35 bg-red-500/10 text-red-300"
            }`}
          >
            <span className="flex items-center gap-2">
              {actionMsg.type === "success" ? (
                <Check className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              {actionMsg.text}
            </span>
            <button
              type="button"
              onClick={() => setActionMsg(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Busca e filtro */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, slug ou e-mail autorizado..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-orange-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 bg-zinc-950 border border-zinc-800 rounded-xl p-1">
            {(
              [
                { id: "all", label: "Todas" },
                { id: "active", label: "Ativas" },
                { id: "due_soon", label: `Vencendo (${stats.dueSoon})` },
                { id: "overdue", label: `Vencidas (${stats.overdue})` },
                { id: "inactive", label: "Desativadas" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  statusFilter === f.id
                    ? "bg-orange-500 text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de barbearias */}
        {loading && tenants.length === 0 ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
            Carregando barbearias...
          </div>
        ) : filteredTenants.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-12 text-center space-y-3">
            <Building2 className="w-10 h-10 text-zinc-600 mx-auto" />
            <p className="text-sm font-semibold text-white">
              Nenhuma barbearia encontrada
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Cadastrar Primeira Barbearia
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTenants.map((t) => (
              <div
                key={t.slug}
                className={`rounded-2xl border p-5 space-y-4 transition ${
                  t.active
                    ? "border-zinc-800 bg-zinc-950"
                    : "border-zinc-800/60 bg-zinc-950/50 opacity-75"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-orange-500/30 bg-zinc-900 flex items-center justify-center shrink-0">
                      {t.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.logoUrl}
                          alt={t.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Scissors className="w-5 h-5 text-orange-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-display text-xl uppercase tracking-wide text-white truncate">
                          {t.name}
                        </h2>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            t.active
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                              : "bg-red-500/15 text-red-400 border-red-500/30"
                          }`}
                        >
                          {t.active ? "Ativa" : "Desativada"}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-orange-400 truncate">
                        /{t.slug} • Plano {t.plan}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {t.nextDueDate && todayIso && (() => {
                          const diff = daysBetweenIso(todayIso, t.nextDueDate);
                          const br = t.nextDueDate.split("-").reverse().join("/");
                          if (diff < 0) {
                            return (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/35">
                                Vencida há {Math.abs(diff)}d ({br})
                              </span>
                            );
                          }
                          if (diff <= 5) {
                            return (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/35">
                                Vence em {diff === 0 ? "hoje" : `${diff}d`} ({br})
                              </span>
                            );
                          }
                          return (
                            <span className="text-[10px] text-zinc-400">
                              Venc: {br}
                            </span>
                          );
                        })()}
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
                          Tema: {t.activeTemplateId ?? "classic-dark"} (
                          {t.ownedTemplateIds?.length ?? 1} lib.)
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={togglingSlug === t.slug}
                    onClick={() => handleToggleActive(t)}
                    title={t.active ? "Desativar barbearia" : "Ativar barbearia"}
                    className={`p-2 rounded-xl border transition cursor-pointer shrink-0 ${
                      t.active
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-red-500/15 hover:text-red-400 hover:border-red-500/30"
                        : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-emerald-500/15 hover:text-emerald-400 hover:border-emerald-500/30"
                    }`}
                  >
                    {togglingSlug === t.slug ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Power className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* E-mails autorizados da barbearia */}
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                    E-mails autorizados ({t.adminEmails.length})
                  </p>
                  {t.adminEmails.length === 0 ? (
                    <p className="text-xs text-zinc-500 italic">
                      Somente Super Admins (nenhum e-mail próprio cadastrado)
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {t.adminEmails.map((em) => (
                        <span
                          key={em}
                          className="text-[11px] px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300"
                        >
                          {em}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Links rápidos e ações */}
                <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/${t.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-orange-500/50 hover:text-orange-300 transition"
                    >
                      Site
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                    <Link
                      href={`/${t.slug}/agendar`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-orange-500/50 hover:text-orange-300 transition"
                    >
                      Agendar
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                    <Link
                      href={`/${t.slug}/admin`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg bg-orange-500/15 border border-orange-500/35 px-2.5 py-1.5 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-zinc-950 transition"
                    >
                      Painel Admin
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setFreeGrantTenant(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/10 px-2.5 py-1.5 text-xs font-bold text-violet-300 hover:bg-violet-500 hover:text-zinc-950 transition cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Liberar Grátis
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentsModalTenant(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-zinc-950 transition cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Pagamentos
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:border-orange-500/60 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    {confirmDeleteSlug === t.slug ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(t.slug)}
                          className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug(null)}
                          className="rounded-lg border border-zinc-700 px-2 py-1.5 text-xs text-zinc-400 cursor-pointer"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSlug(t.slug)}
                        className="p-1.5 rounded-lg border border-zinc-800 text-zinc-500 hover:text-red-400 hover:border-red-500/40 cursor-pointer"
                        title="Excluir barbearia"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
          </>
        )}
      </main>

      {/* Modal Criar / Editar Barbearia */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveModal}
            className="w-full max-w-2xl rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h2 className="font-display text-2xl uppercase tracking-wide text-white">
                  {modal.isEdit
                    ? `Editar ${modal.name}`
                    : "Cadastrar Nova Barbearia"}
                </h2>
                <p className="text-xs text-zinc-400">
                  URL exclusiva: <span className="font-mono text-orange-400">/{modal.slug || "nome-da-barbearia"}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-2 rounded-xl border border-zinc-800 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Nome da Barbearia *
                </label>
                <input
                  type="text"
                  required
                  value={modal.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setModal({
                      ...modal,
                      name: nextName,
                      slug: modal.isEdit ? modal.slug : slugifyName(nextName),
                    });
                  }}
                  placeholder="Ex: Barbearia Imperial"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Slug da URL * {modal.isEdit && "(fixo)"}
                </label>
                <input
                  type="text"
                  required
                  disabled={modal.isEdit}
                  value={modal.slug}
                  onChange={(e) =>
                    setModal({ ...modal, slug: slugifyName(e.target.value) })
                  }
                  placeholder="barbearia-imperial"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm font-mono text-orange-300 focus:outline-none focus:border-orange-500 disabled:opacity-60"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  WhatsApp da Barbearia
                </label>
                <input
                  type="tel"
                  value={modal.whatsappPhone}
                  onChange={(e) =>
                    setModal({
                      ...modal,
                      whatsappPhone: formatPhoneInput(e.target.value),
                    })
                  }
                  placeholder="(85) 99999-9999"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Plano
                </label>
                <select
                  value={modal.plan}
                  onChange={(e) =>
                    setModal({ ...modal, plan: e.target.value as TenantPlan })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
                >
                  {SAAS_PLANS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.priceLabel}
                      {p.period}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Slogan / Frase curta
              </label>
              <input
                type="text"
                value={modal.tagline}
                onChange={(e) => setModal({ ...modal, tagline: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Descrição / Missão
              </label>
              <textarea
                rows={2}
                value={modal.mission}
                onChange={(e) => setModal({ ...modal, mission: e.target.value })}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Endereço completo
                </label>
                <input
                  type="text"
                  value={modal.address}
                  onChange={(e) =>
                    setModal({
                      ...modal,
                      address: e.target.value,
                      addressShort: modal.addressShort || e.target.value,
                    })
                  }
                  placeholder="Av. Exemplo, 100 - Centro, Cidade - UF"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Link do Google Maps
                </label>
                <input
                  type="url"
                  value={modal.mapsUrl}
                  onChange={(e) =>
                    setModal({ ...modal, mapsUrl: e.target.value })
                  }
                  placeholder="https://maps.google.com/..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Logo Upload */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-300 block">
                Logo da Barbearia (opcional)
              </label>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl border border-zinc-800 bg-zinc-900 overflow-hidden flex items-center justify-center shrink-0">
                  {modal.logoBase64 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={modal.logoBase64}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Scissors className="w-6 h-6 text-zinc-600" />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:border-orange-500/60 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Enviar Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {modal.logoBase64 && (
                    <button
                      type="button"
                      onClick={() => setModal({ ...modal, logoBase64: "" })}
                      className="text-xs text-red-400 hover:underline cursor-pointer"
                    >
                      Remover logo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* E-mails autorizados da barbearia */}
            <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
              <label className="text-xs font-bold uppercase tracking-wider text-orange-400 block">
                E-mails autorizados no Painel desta Barbearia
              </label>
              <p className="text-[11px] text-zinc-400">
                Estes e-mails terão acesso apenas a <strong>/{modal.slug || "slug"}/admin</strong> e nunca verão dados de outras barbearias.
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={modal.newEmailInput}
                  onChange={(e) =>
                    setModal({ ...modal, newEmailInput: e.target.value })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddEmailChip();
                    }
                  }}
                  placeholder="dono@barbearia.com"
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={handleAddEmailChip}
                  className="inline-flex items-center gap-1 rounded-xl bg-zinc-800 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-500 hover:text-zinc-950 transition cursor-pointer"
                >
                  <MailPlus className="w-3.5 h-3.5" />
                  Adicionar
                </button>
              </div>
              {modal.adminEmails.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {modal.adminEmails.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950 border border-zinc-700 px-3 py-1 text-xs text-zinc-200"
                    >
                      {email}
                      <button
                        type="button"
                        onClick={() =>
                          setModal({
                            ...modal,
                            adminEmails: modal.adminEmails.filter(
                              (e) => e !== email
                            ),
                          })
                        }
                        className="text-zinc-400 hover:text-red-400 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Cobrança & Templates liberados */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Dia de Vencimento (1–28)
                </label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={modal.billingDay}
                  onChange={(e) =>
                    setModal({
                      ...modal,
                      billingDay: Math.min(
                        28,
                        Math.max(1, Number(e.target.value) || 10)
                      ),
                    })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300">
                  Próximo Vencimento
                </label>
                <input
                  type="date"
                  value={modal.nextDueDate}
                  onChange={(e) =>
                    setModal({ ...modal, nextDueDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-2 pt-1">
                <p className="text-xs font-semibold text-zinc-300">
                  Templates Liberados para esta Barbearia
                </p>
                <div className="flex flex-wrap gap-2">
                  {LANDING_TEMPLATES.map((tpl) => {
                    const checked =
                      tpl.priceCents === 0 ||
                      modal.ownedTemplateIds.includes(tpl.id);
                    return (
                      <label
                        key={tpl.id}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs cursor-pointer ${
                          checked
                            ? "border-orange-500 bg-orange-500/15 text-orange-200 font-semibold"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400"
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={tpl.priceCents === 0}
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(
                                  new Set([...modal.ownedTemplateIds, tpl.id])
                                )
                              : modal.ownedTemplateIds.filter(
                                  (id) => id !== tpl.id
                                );
                            setModal({ ...modal, ownedTemplateIds: next });
                          }}
                          className="accent-orange-500"
                        />
                        {tpl.name}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={modal.active}
                onChange={(e) =>
                  setModal({ ...modal, active: e.target.checked })
                }
                className="accent-orange-500 w-4 h-4"
              />
              Barbearia ativa (visível para clientes e painel liberado)
            </label>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingModal}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer disabled:opacity-60"
              >
                {savingModal && <Loader2 className="w-4 h-4 animate-spin" />}
                {modal.isEdit ? "Salvar Alterações" : "Criar Barbearia"}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Modal Liberar Itens Grátis (Cortesia Master) */}
      {freeGrantTenant && (
        <MasterFreeGrantModal
          tenant={freeGrantTenant}
          getAuthHeaders={getAuthHeaders}
          onClose={() => setFreeGrantTenant(null)}
          onUpdated={(updated, message) => {
            setFreeGrantTenant(updated);
            setTenants((prev) =>
              prev.map((item) => (item.slug === updated.slug ? updated : item))
            );
            setActionMsg({ type: "success", text: message });
          }}
        />
      )}

      {/* Modal Histórico & Registro de Pagamentos */}
      {paymentsModalTenant && (
        <MasterPaymentsModal
          tenant={paymentsModalTenant}
          getAuthHeaders={getAuthHeaders}
          onClose={() => setPaymentsModalTenant(null)}
          onUpdated={(updated) => {
            setPaymentsModalTenant(updated);
            setTenants((prev) =>
              prev.map((item) => (item.slug === updated.slug ? updated : item))
            );
            setActionMsg({
              type: "success",
              text: `Pagamento registrado para "${updated.name}"! Próximo vencimento: ${
                updated.nextDueDate?.split("-").reverse().join("/") ?? "—"
              }.`,
            });
          }}
        />
      )}

      {/* Modal Liberar Template (Leitor WhatsApp) */}
      {templateReleaseOpen && (
        <MasterTemplateReleaseModal
          getAuthHeaders={getAuthHeaders}
          onClose={() => setTemplateReleaseOpen(false)}
          onGranted={(updated, tplName) => {
            setTenants((prev) =>
              prev.map((item) => (item.slug === updated.slug ? updated : item))
            );
            setActionMsg({
              type: "success",
              text: `Template "${tplName}" liberado para "${updated.name}" (/${updated.slug})!`,
            });
          }}
        />
      )}
    </div>
  );
}
