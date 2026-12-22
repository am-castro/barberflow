"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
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
  AlertTriangle,
  BarChart3,
  CalendarDays,
  CreditCard,
  ExternalLink,
  Gift,
  Images,
  LifeBuoy,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Scissors,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { getFortalezaNow } from "@/lib/schedule";
import { SAAS_INFO } from "@/config/barbershop";
import { AdminAccessTab, type ConfigSubTab } from "@/components/admin/AdminAccessTab";
import { AdminAgendaTab } from "@/components/admin/AdminAgendaTab";
import { AdminBillingTab } from "@/components/admin/AdminBillingTab";
import { AdminCustomersTab } from "@/components/admin/AdminCustomersTab";
import { AdminDashboardTab } from "@/components/admin/AdminDashboardTab";
import { AdminFinanceTab } from "@/components/admin/AdminFinanceTab";
import { AdminInventoryTab } from "@/components/admin/AdminInventoryTab";
import { AdminTicketsTab } from "@/components/admin/AdminTicketsTab";
import { ChangelogModal } from "@/components/admin/ChangelogModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  APP_VERSION,
  getUnseenChangelog,
  type ChangelogEntry,
} from "@/config/changelog";
import {
  applyTenantAccentColor,
  resetTenantAccentColor,
} from "@/lib/accent-theme";
import type { TenantBillingSummary } from "@/lib/billing";
import { createGoogleProvider, getClientAuth } from "@/lib/firebase-client";
import type { TenantRecord } from "@/lib/tenants-store";

type AdminTab =
  | "dashboard"
  | "agenda"
  | "customers"
  | "inventory"
  | "finance"
  | "config"
  | "tickets"
  | "billing";

function TenantAdminContent() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug ?? "");
  const isDemoTenant = slug === SAAS_INFO.demoSlug;

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const authRef = useRef<Auth | null>(null);

  const [verifying, setVerifying] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [tenant, setTenant] = useState<TenantRecord | null>(null);
  const [billing, setBilling] = useState<TenantBillingSummary | null>(null);
  const [accessError, setAccessError] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const tabHydratedRef = useRef(false);
  const [configSubTab, setConfigSubTab] = useState<ConfigSubTab>("access");

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const auth = await getClientAuth();
    const user = auth?.currentUser;
    if (!user) return {};
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }, []);
  const [unseenChangelog, setUnseenChangelog] = useState<ChangelogEntry[]>([]);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [overdueModalOpen, setOverdueModalOpen] = useState(false);
  const [isOverdue, setIsOverdue] = useState(false);
  const [welcomeTrialModalOpen, setWelcomeTrialModalOpen] = useState(false);
  const [unreadTicketsCount, setUnreadTicketsCount] = useState(0);

  const isBillingLocked = Boolean(billing?.locked && !isSuperAdmin);

  useEffect(() => {
    if (tenant?.accentColor) {
      applyTenantAccentColor(tenant.accentColor);
    }
    return () => {
      resetTenantAccentColor();
    };
  }, [tenant?.accentColor]);

  useEffect(() => {
    if (!authorized || !tenant || !billing || isBillingLocked) return;
    if (tenant.slug === SAAS_INFO.demoSlug) return;
    if (!billing.isInTrial) return;

    try {
      const key = `navalhete_trial_welcome_${tenant.slug}`;
      const alreadySeen = localStorage.getItem(key) === "1";
      if (!alreadySeen) {
        setWelcomeTrialModalOpen(true);
      }
    } catch {
      // ignore
    }
  }, [authorized, tenant, billing, isBillingLocked]);

  function handleDismissWelcomeTrial(goToBilling = false) {
    setWelcomeTrialModalOpen(false);
    if (tenant) {
      try {
        localStorage.setItem(`navalhete_trial_welcome_${tenant.slug}`, "1");
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          if (url.searchParams.has("welcome_trial")) {
            url.searchParams.delete("welcome_trial");
            window.history.replaceState({}, "", url.pathname + url.search);
          }
        }
      } catch {
        // ignore
      }
    }
    if (goToBilling) {
      setActiveTab("billing");
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return;
    const validTabs: AdminTab[] = [
      "dashboard",
      "agenda",
      "customers",
      "inventory",
      "finance",
      "config",
      "tickets",
      "billing",
    ];
    const urlTab = new URLSearchParams(window.location.search).get("tab");
    let savedTab: string | null = null;
    try {
      savedTab = localStorage.getItem(`navalhete_admin_tab_${slug}`);
    } catch {
      // ignore
    }
    const candidate = urlTab || savedTab;
    if (candidate && validTabs.includes(candidate as AdminTab)) {
      setActiveTab(candidate as AdminTab);
    }
    tabHydratedRef.current = true;
  }, [slug]);

  useEffect(() => {
    if (!authorized || !tenant || isBillingLocked) return;
    let cancelled = false;
    const validTabs: AdminTab[] = [
      "dashboard",
      "agenda",
      "customers",
      "inventory",
      "finance",
      "config",
      "tickets",
      "billing",
    ];
    const urlTab =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("tab")
        : null;
    getAuthHeaders()
      .then((headers) =>
        fetch(`/api/t/${encodeURIComponent(tenant.slug)}/admin/preferences`, {
          headers,
          cache: "no-store",
        })
      )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const prefs = data?.preferences;
        if (!urlTab && prefs?.activeTab && validTabs.includes(prefs.activeTab)) {
          setActiveTab(prefs.activeTab as AdminTab);
        }
        if (typeof prefs?.lastSeenVersion === "string" && prefs.lastSeenVersion) {
          const userKey = (firebaseUser?.email ?? "demo").toLowerCase();
          try {
            localStorage.setItem(
              `navalho_seen_version_${tenant.slug}_${userKey}`,
              prefs.lastSeenVersion
            );
          } catch {
            // ignore
          }
          const unseen = getUnseenChangelog(prefs.lastSeenVersion);
          if (unseen.length === 0) {
            setShowWhatsNew(false);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authorized, tenant, isBillingLocked, firebaseUser?.email, getAuthHeaders]);

  useEffect(() => {
    if (!tabHydratedRef.current || typeof window === "undefined") return;
    if (isBillingLocked) return;
    try {
      localStorage.setItem(`navalhete_admin_tab_${slug}`, activeTab);
      const url = new URL(window.location.href);
      if (url.searchParams.get("tab") !== activeTab) {
        url.searchParams.set("tab", activeTab);
        window.history.replaceState({}, "", url.pathname + url.search);
      }
    } catch {
      // ignore
    }
    if (authorized && tenant) {
      getAuthHeaders()
        .then((headers) =>
          fetch(`/api/t/${encodeURIComponent(tenant.slug)}/admin/preferences`, {
            method: "PUT",
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify({ activeTab }),
          })
        )
        .catch(() => {});
    }
  }, [activeTab, slug, isBillingLocked, authorized, tenant, getAuthHeaders]);

  useEffect(() => {
    if (isBillingLocked && activeTab !== "billing" && activeTab !== "tickets") {
      setActiveTab("billing");
    }
  }, [isBillingLocked, activeTab]);

  useEffect(() => {
    if (!authorized || !tenant || isBillingLocked) return;
    if (tenant.slug === SAAS_INFO.demoSlug) return;
    const due = tenant.nextDueDate;
    if (!due) return;
    const todayIso = getFortalezaNow().dateStr;
    if (due < todayIso) {
      setIsOverdue(true);
      setOverdueModalOpen(true);
    } else {
      setIsOverdue(false);
    }
  }, [authorized, tenant, isBillingLocked]);

  useEffect(() => {
    if (!authorized || !tenant || isBillingLocked) return;
    // Só dispara o modal automático para usuários autenticados (ou visitante no demo na primeira visita)
    const userKey = (firebaseUser?.email ?? "demo").toLowerCase();
    try {
      const storageKey = `navalho_seen_version_${tenant.slug}_${userKey}`;
      const lastSeen = localStorage.getItem(storageKey);
      const unseen = getUnseenChangelog(lastSeen);
      if (unseen.length > 0) {
        setUnseenChangelog(unseen);
        setShowWhatsNew(true);
      }
    } catch {
      // ignore
    }
  }, [authorized, tenant, firebaseUser?.email]);

  function handleCloseWhatsNew() {
    // Fecha sem marcar como lida: continuará aparecendo ao abrir até clicar em "Entendi"
    setShowWhatsNew(false);
  }

  function handleAcknowledgeWhatsNew() {
    setShowWhatsNew(false);
    if (tenant) {
      const userKey = (firebaseUser?.email ?? "demo").toLowerCase();
      try {
        localStorage.setItem(
          `navalho_seen_version_${tenant.slug}_${userKey}`,
          APP_VERSION
        );
      } catch {
        // ignore
      }
      getAuthHeaders()
        .then((headers) =>
          fetch(`/api/t/${encodeURIComponent(tenant.slug)}/admin/preferences`, {
            method: "PUT",
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify({ lastSeenVersion: APP_VERSION }),
          })
        )
        .catch(() => {});
    }
  }

  const trackTabClick = useCallback(
    (tab: AdminTab) => {
      if (!authorized || !tenant || isBillingLocked) return;
      if (
        firebaseUser?.email?.toLowerCase() === "antoniomarcos.mc36@gmail.com"
      ) {
        return;
      }
      const labels: Record<AdminTab, string> = {
        dashboard: "Painel (Início)",
        agenda: "Agenda",
        customers: "Clientes",
        inventory: "Estoque",
        finance: "Financeiro",
        config: "Configurações",
        tickets: "Suporte & Tickets",
        billing: "Assinatura / Pagamento",
      };
      getAuthHeaders()
        .then((headers) =>
          fetch(`/api/t/${encodeURIComponent(tenant.slug)}/admin/analytics`, {
            method: "POST",
            headers: { ...headers, "Content-Type": "application/json" },
            body: JSON.stringify({
              screenKey: tab,
              label: labels[tab],
            }),
          })
        )
        .catch(() => {});
    },
    [authorized, tenant, isBillingLocked, firebaseUser?.email, getAuthHeaders]
  );

  function handleSelectTab(tab: AdminTab) {
    setActiveTab(tab);
    trackTabClick(tab);
  }

  useEffect(() => {
    if (!authorized || !tenant) return;
    let active = true;
    const fetchUnread = async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch(
          `/api/t/${encodeURIComponent(tenant.slug)}/admin/tickets`,
          { headers, cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data.tickets) ? data.tickets : [];
        const count = list.filter(
          (t: { unreadByTenant?: boolean }) => Boolean(t.unreadByTenant)
        ).length;
        if (active) setUnreadTicketsCount(count);
      } catch {
        // ignore
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authorized, tenant, getAuthHeaders]);

  const verifyAccess = useCallback(async () => {
    if (!slug) return;
    setVerifying(true);
    setAccessError("");
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/t/${encodeURIComponent(slug)}/admin/access`,
        {
          headers,
          cache: "no-store",
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setAuthorized(false);
        setTenant(null);
        setBilling(null);
        setAccessError(data.error || "Acesso não autorizado para esta barbearia.");
        return;
      }
      setAuthorized(true);
      setIsSuperAdmin(Boolean(data.user?.isSuperAdmin));
      setTenant(data.tenant as TenantRecord);
      setBilling((data.billing as TenantBillingSummary) ?? null);
    } catch (err) {
      setAuthorized(false);
      setBilling(null);
      setAccessError(
        err instanceof Error ? err.message : "Erro ao verificar permissão."
      );
    } finally {
      setVerifying(false);
    }
  }, [slug, getAuthHeaders]);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    getClientAuth().then((auth) => {
      authRef.current = auth;
      if (!auth) {
        setAuthReady(true);
        if (isDemoTenant) verifyAccess();
        return;
      }
      getRedirectResult(auth).catch(() => {});
      unsub = onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        setAuthReady(true);
        if (user || isDemoTenant) {
          verifyAccess();
        } else {
          setAuthorized(false);
          setTenant(null);
          setAccessError("");
        }
      });
    });
    return () => {
      if (unsub) unsub();
    };
  }, [verifyAccess, isDemoTenant]);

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
          err instanceof Error ? err.message : "Erro ao redirecionar para o Google."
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
                : "Erro ao redirecionar para o Google."
            );
            setSigningIn(false);
          });
          return;
        }
        setAccessError(
          popupErr instanceof Error
            ? popupErr.message
            : "Erro ao fazer login com Google."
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

  if (!authReady || ((firebaseUser || isDemoTenant) && verifying && !authorized)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2.5">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
        Verificando acesso...
      </div>
    );
  }

  if (!firebaseUser && !isDemoTenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] p-4">
        <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-950 p-7 space-y-6 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center mx-auto">
            <Scissors className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl uppercase tracking-wide text-white">
              Painel Administrativo
            </h1>
            <p className="text-xs font-mono text-orange-400">/{slug}</p>
            <p className="text-xs text-zinc-400 pt-1">
              Entre com uma conta Google autorizada para gerenciar esta barbearia.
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
            href={`/${slug}`}
            className="inline-block text-xs text-zinc-500 hover:text-zinc-300 transition"
          >
            ← Voltar para a barbearia
          </Link>
        </div>
      </div>
    );
  }

  if (!authorized || !tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] p-4">
        <div className="w-full max-w-md rounded-3xl border border-red-500/30 bg-zinc-950 p-7 space-y-5 text-center">
          <ShieldAlert className="w-12 h-12 text-red-400 mx-auto" />
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl uppercase text-white">
              Acesso Negado
            </h1>
            <p className="text-xs text-red-300">
              {accessError || "Seu e-mail não tem permissão para acessar esta barbearia."}
            </p>
            {firebaseUser?.email && (
              <p className="text-[11px] text-zinc-500">
                Logado como: {firebaseUser.email}
              </p>
            )}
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
              href={`/${slug}`}
              className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-zinc-950"
            >
              Ver Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "dashboard", label: "Painel", icon: BarChart3 },
    { id: "agenda", label: "Agenda", icon: CalendarDays },
    { id: "customers", label: "Clientes", icon: Users },
    { id: "inventory", label: "Estoque", icon: Package },
    { id: "finance", label: "Financeiro", icon: Wallet },
    { id: "config", label: "Config", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 pb-24 lg:pb-10 lg:flex">
      {/* Desktop Sidebar (lg+) */}
      {!isBillingLocked && (
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-zinc-800/80 bg-zinc-950/95">
          {/* Brand */}
          <div className="px-5 py-5 border-b border-zinc-800/70 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900 flex items-center justify-center shrink-0">
              {tenant.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenant.logoUrl}
                  alt={tenant.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Scissors className="w-4 h-4 text-orange-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display text-base uppercase tracking-wide text-white leading-tight truncate">
                {tenant.name}
              </p>
              <p className="text-[11px] text-zinc-500 truncate">
                {firebaseUser?.email ?? "Modo Demonstração"}
              </p>
            </div>
          </div>

          {/* Primary Nav */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              Gestão
            </p>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-orange-500/12 text-orange-400 border border-orange-500/25"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70 border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}

            <div className="pt-4 mt-4 border-t border-zinc-800/70 space-y-1">
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                Conta &amp; Ajuda
              </p>
              {!isDemoTenant && (
                <button
                  type="button"
                  onClick={() => handleSelectTab("billing")}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    activeTab === "billing"
                      ? "bg-orange-500/12 text-orange-400 border border-orange-500/25"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70 border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <CreditCard className="w-4 h-4 shrink-0" />
                    Assinatura
                  </span>
                  {billing?.isInTrial && (
                    <span className="text-[10px] font-bold text-zinc-400 bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded-md">
                      {billing.trialDaysLeft}d
                    </span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleSelectTab("tickets")}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  activeTab === "tickets"
                    ? "bg-orange-500/12 text-orange-400 border border-orange-500/25"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <LifeBuoy className="w-4 h-4 shrink-0" />
                  Suporte
                </span>
                {unreadTicketsCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-zinc-950 text-[10px] font-extrabold inline-flex items-center justify-center">
                    {unreadTicketsCount}
                  </span>
                )}
              </button>
              {isSuperAdmin && (
                <Link
                  href="/master"
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-orange-400 hover:bg-zinc-900/70 transition"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  Painel Master
                </Link>
              )}
            </div>
          </nav>

          {/* Footer Utilities */}
          <div className="p-3 border-t border-zinc-800/70 flex items-center justify-between gap-2">
            <Link
              href={`/${tenant.slug}`}
              target="_blank"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-[11px] font-semibold text-zinc-300 hover:text-white hover:border-zinc-700 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Ver Site
            </Link>
            <ThemeToggle className="w-8 h-8" />
            {firebaseUser && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sair"
                className="p-2 rounded-xl border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-rose-400 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </aside>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
      {/* Topbar Mobile (oculta no desktop quando sidebar está ativa) */}
      <header className={`sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md ${!isBillingLocked ? "lg:hidden" : ""}`}>
        <div className="max-w-7xl mx-auto px-4 h-15 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900 flex items-center justify-center shrink-0">
              {tenant.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenant.logoUrl}
                  alt={tenant.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Scissors className="w-4 h-4 text-orange-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display text-base uppercase tracking-wide text-white leading-tight truncate">
                {tenant.name}
              </p>
              <p className="text-[10px] text-zinc-500 truncate">
                {firebaseUser?.email ?? "Modo Demonstração"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isDemoTenant && (
              <button
                type="button"
                onClick={() => handleSelectTab("billing")}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                  isBillingLocked
                    ? "border-rose-500 bg-rose-500 text-white"
                    : activeTab === "billing"
                      ? "border-orange-500 bg-orange-500 text-zinc-950"
                      : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
                }`}
                title="Assinatura e Pagamento"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">
                  {isBillingLocked
                    ? "Pagar"
                    : billing?.isInTrial
                      ? `Teste (${billing.trialDaysLeft}d)`
                      : "Assinatura"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSelectTab("tickets")}
              className={`relative inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                activeTab === "tickets"
                  ? "border-orange-500 bg-orange-500 text-zinc-950"
                  : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
              }`}
              title="Suporte & Tickets"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Suporte</span>
              {unreadTicketsCount > 0 && (
                <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-zinc-950 text-[10px] font-extrabold inline-flex items-center justify-center">
                  {unreadTicketsCount}
                </span>
              )}
            </button>
            <ThemeToggle className="w-8 h-8" />
            {isSuperAdmin && (
              <Link
                href="/master"
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-zinc-300 hover:text-orange-400 transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Master
              </Link>
            )}
            <Link
              href={`/${tenant.slug}`}
              target="_blank"
              title="Abrir site público"
              className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white transition"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>
            {firebaseUser && (
              <button
                type="button"
                onClick={handleLogout}
                title="Sair"
                className="p-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-rose-400 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Faixa discreta de Modo Demonstração */}
      {isDemoTenant && !isSuperAdmin && (
        <div className="bg-zinc-950 border-b border-zinc-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center gap-2 text-xs text-zinc-400">
            <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
            <span>
              <strong className="text-zinc-200">Modo Demonstração:</strong> explore todos os painéis livremente. Alterações não são gravadas no banco.
            </span>
          </div>
        </div>
      )}

      {/* Faixa de bloqueio por assinatura vencida / fim do teste de 30 dias */}
      {isBillingLocked && (
        <div className="bg-rose-500/10 border-b border-rose-500/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 text-xs text-rose-200 font-semibold">
            <Lock className="w-4 h-4 shrink-0 text-rose-400" />
            <span>
              Sistema temporariamente bloqueado — efetue o pagamento abaixo via
              Pix ou Cartão para liberar imediatamente todo o painel e o site da
              sua barbearia.
            </span>
          </div>
        </div>
      )}

      {/* Notificação discreta de ticket respondido */}
      {unreadTicketsCount > 0 && activeTab !== "tickets" && (
        <div className="bg-zinc-950 border-b border-zinc-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-zinc-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              Você tem{" "}
              <strong className="text-white">
                {unreadTicketsCount}{" "}
                {unreadTicketsCount === 1
                  ? "ticket respondido"
                  : "tickets respondidos"}
              </strong>{" "}
              pelo suporte.
            </span>
            <button
              type="button"
              onClick={() => handleSelectTab("tickets")}
              className="text-[11px] font-bold text-orange-400 hover:text-orange-300 cursor-pointer shrink-0"
            >
              Ver Ticket →
            </button>
          </div>
        </div>
      )}

      {/* Faixa neutra e compacta no topo com tempo restante + Estender Tempo */}
      {!isBillingLocked && !isDemoTenant && billing && (
        <div className="bg-zinc-950/80 border-b border-zinc-800/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-zinc-400 flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  billing.isInTrial
                    ? "bg-orange-400"
                    : (billing.daysUntilDue ?? 30) <= 5
                      ? "bg-amber-400"
                      : "bg-emerald-400"
                }`}
              />
              {billing.isInTrial ? (
                <>
                  Licença de Teste:{" "}
                  <strong className="text-zinc-200">
                    {billing.trialDaysLeft}{" "}
                    {billing.trialDaysLeft === 1 ? "dia restante" : "dias restantes"}
                  </strong>{" "}
                  <span className="hidden sm:inline text-zinc-500">
                    (até {billing.trialEndsAt.split("-").reverse().join("/")})
                  </span>
                </>
              ) : (
                <>
                  Assinatura Ativa:{" "}
                  <strong className="text-zinc-200">
                    {Math.max(0, billing.daysUntilDue ?? 0)}{" "}
                    {(billing.daysUntilDue ?? 0) === 1 ? "dia restante" : "dias restantes"}
                  </strong>{" "}
                  <span className="hidden sm:inline text-zinc-500">
                    (vence em{" "}
                    {(billing.nextDueDate || billing.trialEndsAt)
                      .split("-")
                      .reverse()
                      .join("/")}
                    )
                  </span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("billing")}
              className="text-[11px] font-bold text-orange-400 hover:text-orange-300 cursor-pointer shrink-0"
            >
              Estender Tempo →
            </button>
          </div>
        </div>
      )}

      {/* Faixa de lembrete se mensalidade vencida */}
      {isOverdue && tenant.nextDueDate && (
        <div className="bg-rose-500/10 border-b border-rose-500/25">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-rose-300 font-medium flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Mensalidade vencida em{" "}
              {tenant.nextDueDate.split("-").reverse().join("/")}.
            </span>
            <button
              type="button"
              onClick={() => setOverdueModalOpen(true)}
              className="text-[11px] font-bold text-rose-300 underline cursor-pointer"
            >
              Ver detalhes
            </button>
          </div>
        </div>
      )}

      {/* Modal de Boas-Vindas no Primeiro Login (Período Gratuito de 30 Dias) */}
      {welcomeTrialModalOpen && billing?.isInTrial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-emerald-500/45 bg-zinc-950 p-6 space-y-4 shadow-2xl animate-fade-in-up">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                  <Gift className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300">
                    Licença de Teste Ativada
                  </span>
                  <h3 className="font-display text-xl uppercase tracking-wide text-white">
                    Bem-vindo! 30 Dias Grátis
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDismissWelcomeTrial(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-200 leading-relaxed">
              O primeiro período de testes da{" "}
              <strong className="text-white">{tenant.name}</strong> é{" "}
              <strong className="text-emerald-300">100% gratuito por 30 dias</strong>{" "}
              (até{" "}
              <strong>
                {billing.trialEndsAt.split("-").reverse().join("/")}
              </strong>
              ). Você já pode usar agenda, clientes, caixa, estoque e seu site
              público sem pagar nada agora!
            </p>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 text-xs text-zinc-300 leading-relaxed">
              Quando quiser assinar ou estender seu acesso, clique em{" "}
              <strong className="text-orange-400">Estender Tempo</strong> no
              Painel: os <strong className="text-white">+30 dias</strong>{" "}
              comprados são <strong>somados</strong> aos seus dias grátis
              restantes.
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleDismissWelcomeTrial(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 transition cursor-pointer"
              >
                Começar a Usar Grátis
              </button>
              <button
                type="button"
                onClick={() => handleDismissWelcomeTrial(true)}
                className="rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-zinc-950 transition cursor-pointer"
              >
                Estender Tempo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Lembrete de Pagamento (Mensalidade Vencida) */}
      {overdueModalOpen && tenant.nextDueDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-amber-500/40 bg-zinc-950 p-6 space-y-4 shadow-2xl animate-fade-in-up">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg uppercase tracking-wide text-white">
                    Lembrete de Pagamento
                  </h3>
                  <p className="text-[11px] text-amber-300 font-semibold">
                    Vencimento: {tenant.nextDueDate.split("-").reverse().join("/")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOverdueModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-zinc-200 leading-relaxed">
              Seu pagamento mensal ainda não foi confirmado. Para evitar a
              suspensão temporária do site e dos agendamentos da{" "}
              <strong>{tenant.name}</strong>, regularize sua mensalidade.
            </p>

            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Se o pagamento já estiver efetuado, por favor ignore este aviso —
              esta mensagem deve sumir automaticamente em até 1 dia após a
              confirmação do pagamento.
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setOverdueModalOpen(false);
                  setActiveTab("billing");
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                Pagar Agora (Mercado Pago)
              </button>
              <button
                type="button"
                onClick={() => setOverdueModalOpen(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo */}
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 lg:pt-7 flex-1">
        {((isBillingLocked && activeTab !== "tickets") ||
          activeTab === "billing") && (
          <AdminBillingTab
            slug={tenant.slug}
            barbershopName={tenant.name}
            userEmail={firebaseUser?.email ?? ""}
            getAuthHeaders={getAuthHeaders}
            onBillingUpdated={verifyAccess}
          />
        )}
        {!isBillingLocked && activeTab === "dashboard" && (
          <AdminDashboardTab
            slug={tenant.slug}
            barbershopName={tenant.name}
            billing={billing}
            getAuthHeaders={getAuthHeaders}
            onOpenBackups={() => {
              setConfigSubTab("backup");
              setActiveTab("config");
            }}
            onOpenFinance={() => setActiveTab("finance")}
            onOpenBilling={() => setActiveTab("billing")}
          />
        )}
        {!isBillingLocked && activeTab === "agenda" && (
          <AdminAgendaTab
            slug={tenant.slug}
            barbershopName={tenant.name}
            getAuthHeaders={getAuthHeaders}
          />
        )}
        {!isBillingLocked && activeTab === "customers" && (
          <AdminCustomersTab
            slug={tenant.slug}
            barbershopName={tenant.name}
            getAuthHeaders={getAuthHeaders}
          />
        )}
        {!isBillingLocked && activeTab === "inventory" && (
          <AdminInventoryTab
            slug={tenant.slug}
            getAuthHeaders={getAuthHeaders}
          />
        )}
        {!isBillingLocked && activeTab === "finance" && (
          <AdminFinanceTab
            slug={tenant.slug}
            getAuthHeaders={getAuthHeaders}
          />
        )}
        {!isBillingLocked && activeTab === "config" && (
          <AdminAccessTab
            slug={tenant.slug}
            barbershopName={tenant.name}
            getAuthHeaders={getAuthHeaders}
            initialSubTab={configSubTab}
            currentUserEmail={firebaseUser?.email ?? ""}
          />
        )}
        {activeTab === "tickets" && (
          <AdminTicketsTab
            slug={tenant.slug}
            getAuthHeaders={getAuthHeaders}
            onUnreadCountChange={setUnreadTicketsCount}
          />
        )}
      </main>

      <ChangelogModal
        open={showWhatsNew}
        entries={unseenChangelog}
        isAutoWhatsNew
        onClose={handleCloseWhatsNew}
        onAcknowledge={handleAcknowledgeWhatsNew}
      />

      {/* Bottom Tab Bar PWA — apenas mobile/tablet (no desktop usa a Sidebar lateral) */}
      {!isBillingLocked && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur-md">
          <div className="max-w-4xl mx-auto grid grid-cols-6 gap-0.5 px-1 py-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 px-0.5 rounded-xl transition cursor-pointer min-w-0 ${
                    active
                      ? "bg-orange-500/15 text-orange-400"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-[9px] sm:text-[10px] font-bold leading-none truncate max-w-full">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
      </div>
    </div>
  );
}

export default function TenantAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          Verificando acesso...
        </div>
      }
    >
      <TenantAdminContent />
    </Suspense>
  );
}
