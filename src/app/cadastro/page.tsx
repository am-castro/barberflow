"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Gift,
  Loader2,
  LogOut,
  Scissors,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SAAS_INFO, SAAS_PLANS } from "@/config/barbershop";
import { ThemeToggle } from "@/components/ThemeToggle";
import { createGoogleProvider, getClientAuth } from "@/lib/firebase-client";
import { formatPhoneInput } from "@/lib/phone";
import type { TenantPlan } from "@/lib/tenants-store";

interface ExistingTenantItem {
  slug: string;
  name: string;
  plan: TenantPlan;
  active: boolean;
  logoUrl?: string;
  nextDueDate?: string;
  trialEndsAt?: string;
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

function CadastroContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPlanParam = searchParams.get("plano");
  const initialPlan: TenantPlan =
    initialPlanParam === "essencial" ||
    initialPlanParam === "profissional" ||
    initialPlanParam === "multi"
      ? initialPlanParam
      : "profissional";

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const authRef = useRef<Auth | null>(null);

  const [myTenants, setMyTenants] = useState<ExistingTenantItem[]>([]);
  const [loadingTenants, setLoadingTenants] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [plan, setPlan] = useState<TenantPlan>(initialPlan);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const loadMyTenants = useCallback(async (user: User) => {
    setLoadingTenants(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/onboarding", {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setMyTenants(Array.isArray(data.tenants) ? data.tenants : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingTenants(false);
    }
  }, []);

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
          loadMyTenants(user);
        } else {
          setMyTenants([]);
        }
      });
    });
    return () => {
      if (unsub) unsub();
    };
  }, [loadMyTenants]);

  function handleGoogleLogin(useRedirect = false) {
    const auth = authRef.current;
    if (!auth) {
      setErrorMsg("Autenticação ainda carregando. Tente novamente em 1 segundo.");
      return;
    }
    setSigningIn(true);
    setErrorMsg("");
    const provider = createGoogleProvider();

    if (useRedirect) {
      signInWithRedirect(auth, provider).catch((err) => {
        setErrorMsg(
          err instanceof Error ? err.message : "Erro ao redirecionar para o Google."
        );
        setSigningIn(false);
      });
      return;
    }

    signInWithPopup(auth, provider)
      .then(() => setSigningIn(false))
      .catch((err) => {
        const code = (err as { code?: string })?.code ?? "";
        if (
          code === "auth/popup-blocked" ||
          code === "auth/popup-closed-by-user" ||
          code === "auth/cancelled-popup-request"
        ) {
          signInWithRedirect(auth, provider).catch(() => setSigningIn(false));
          return;
        }
        setErrorMsg(
          err instanceof Error ? err.message : "Não foi possível entrar com o Google."
        );
        setSigningIn(false);
      });
  }

  async function handleLogout() {
    if (authRef.current) {
      await signOut(authRef.current);
    }
  }

  async function handleCreateBarbershop(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    setSubmitting(true);
    setErrorMsg("");

    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          slug: slug || slugify(name),
          whatsappPhone: whatsapp,
          address,
          plan,
          acceptedTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao criar sua barbearia.");
      }

      const createdSlug = data.tenant?.slug;
      router.push(`/${createdSlug}/admin?welcome_trial=1`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erro ao ativar sua barbearia."
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-zinc-100 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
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
                Criar Conta • 30 Dias Grátis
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
              Voltar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Banner 30 dias grátis */}
        <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/12 via-zinc-950 to-zinc-950 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-300">
              Licença de Teste Gratuita • Sem Cartão
            </p>
            <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-white">
              Ative sua barbearia agora com 30 dias grátis
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300">
              Faça login com sua conta Google, cadastre o nome da sua barbearia e comece a usar hoje mesmo. Depois você pode ativar ou estender via Pix ou Cartão direto no painel.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!authReady ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
            Carregando...
          </div>
        ) : !firebaseUser ? (
          /* Passo 1: Login com Google */
          <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-orange-500/15 border border-orange-500/35 text-orange-400 flex items-center justify-center mx-auto">
              <Scissors className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl uppercase tracking-wide text-white">
                Entre com sua conta Google
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
                Usamos sua conta Google para proteger o painel da sua barbearia (sem precisar decorar senhas). Se você já tem barbearia cadastrada, ela aparecerá logo após entrar.
              </p>
            </div>

            <div className="max-w-sm mx-auto space-y-2.5 pt-1">
              <button
                type="button"
                disabled={signingIn}
                onClick={() => handleGoogleLogin(false)}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-orange-500 px-5 py-3.5 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-50 transition cursor-pointer shadow-lg shadow-orange-950/30"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                {signingIn ? "Conectando..." : "Continuar com Google"}
              </button>

              <button
                type="button"
                disabled={signingIn}
                onClick={() => handleGoogleLogin(true)}
                className="w-full text-[11px] text-zinc-500 hover:text-zinc-300 py-1 cursor-pointer"
              >
                Problemas com pop-up? Entrar por redirecionamento
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Conta conectada */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-zinc-500">Conectado como</p>
                <p className="text-sm font-bold text-white truncate">
                  {firebaseUser.displayName || firebaseUser.email}
                </p>
                <p className="text-xs text-zinc-400 truncate">
                  {firebaseUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-red-400 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Trocar conta
              </button>
            </div>

            {/* Barbearias já existentes desta conta */}
            {loadingTenants ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 flex items-center gap-2 text-xs text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
                Verificando se você já possui barbearia cadastrada...
              </div>
            ) : myTenants.length > 0 ? (
              <div className="rounded-3xl border border-orange-500/40 bg-orange-500/5 p-5 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" />
                  Suas Barbearias Cadastradas ({myTenants.length})
                </p>
                <div className="space-y-2">
                  {myTenants.map((t) => (
                    <div
                      key={t.slug}
                      className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-white">{t.name}</p>
                        <p className="text-xs text-zinc-400">
                          /{t.slug} • Plano {t.plan}
                        </p>
                      </div>
                      <Link
                        href={`/${t.slug}/admin`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition"
                      >
                        Abrir Painel
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Formulário de criação de nova barbearia */}
            <form
              onSubmit={handleCreateBarbershop}
              className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <div>
                <h2 className="font-display text-xl sm:text-2xl uppercase tracking-wide text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-orange-400" />
                  Dados da Sua Barbearia
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Você poderá editar tudo (logo, fotos, serviços e barbeiros) depois dentro do painel.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    Nome da Barbearia *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!slugTouched) setSlug(slugify(e.target.value));
                    }}
                    placeholder="Ex: Barbearia Dom Pedro"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    Link da sua Barbearia *
                  </label>
                  <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900 overflow-hidden">
                    <span className="pl-3 pr-1 text-xs text-zinc-500 select-none">
                      navalhete.vercel.app/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlug(slugify(e.target.value));
                      }}
                      placeholder="dom-pedro"
                      className="flex-1 bg-transparent py-2.5 pr-3 text-sm font-mono text-orange-300 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    WhatsApp da Barbearia *
                  </label>
                  <input
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(formatPhoneInput(e.target.value))}
                    placeholder="(85) 99999-9999"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    Endereço (opcional)
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Rua, número, bairro — Cidade/UF"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500"
                  />
                </div>
              </div>

              {/* Seleção do Plano */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300">
                  Plano escolhido (você só paga após os 30 dias grátis)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SAAS_PLANS.map((p) => {
                    const selected = plan === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlan(p.id as TenantPlan)}
                        className={`text-left rounded-2xl border p-3.5 transition cursor-pointer space-y-1 ${
                          selected
                            ? "border-orange-500 bg-orange-500/12"
                            : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display text-base uppercase text-white">
                            {p.name}
                          </span>
                          {selected && (
                            <span className="w-4 h-4 rounded-full bg-orange-500 text-zinc-950 flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-orange-400">
                          {p.priceLabel}
                          <span className="text-[11px] text-zinc-400 font-normal">
                            {p.period}
                          </span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Aceite dos Termos de Uso */}
              <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 accent-orange-500"
                />
                <span>
                  Li e concordo com os{" "}
                  <Link
                    href="/contratos?tipo=termos"
                    target="_blank"
                    className="text-orange-400 hover:underline font-semibold"
                  >
                    Termos de Uso do {SAAS_INFO.name}
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || !acceptedTerms}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-4 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-50 transition cursor-pointer shadow-xl shadow-orange-950/35"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Gift className="w-4 h-4" />
                )}
                {submitting
                  ? "Criando sua barbearia..."
                  : "Ativar 30 Dias Grátis Agora"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default function CadastroPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          Carregando cadastro...
        </div>
      }
    >
      <CadastroContent />
    </Suspense>
  );
}
