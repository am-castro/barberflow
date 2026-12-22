"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  Clock,
  FileBadge2,
  Gift,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  BOOKING_MODE_OPTIONS,
  SAAS_INFO,
  SAAS_PLANS,
  type BookingMode,
} from "@/config/barbershop";
import {
  INVITE_REF_STORAGE_KEY,
  PARTNER_REF_STORAGE_KEY,
} from "@/components/ReferralTracker";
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

function formatCpfCnpj(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1-$2");
  }
  return digits
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

async function compressLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Erro ao ler imagem."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const maxSide = 400;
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
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const WIZARD_STEPS = [
  { num: 1, title: "Barbearia", icon: Scissors },
  { num: 2, title: "CPF / Dados", icon: FileBadge2 },
  { num: 3, title: "Horários", icon: Clock },
  { num: 4, title: "Plano Grátis", icon: Gift },
] as const;

export function UnifiedLoginOnboarding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPlanParam = searchParams.get("plano");
  const forceNew = searchParams.get("nova") === "1";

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

  const [checkingTenants, setCheckingTenants] = useState(false);
  const [myTenants, setMyTenants] = useState<ExistingTenantItem[]>([]);
  const [redirectingTo, setRedirectingTo] = useState<ExistingTenantItem | null>(
    null
  );
  const [showWizard, setShowWizard] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Campos do Wizard passo a passo
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [tagline, setTagline] = useState(
    "Corte, barba e estilo com atendimento de alto padrão."
  );
  const [logoUrl, setLogoUrl] = useState("");

  const [ownerName, setOwnerName] = useState("");
  const [documentId, setDocumentId] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");

  const [bookingMode, setBookingMode] = useState<BookingMode>("direct_confirm");
  const [weekdayOpen, setWeekdayOpen] = useState("09:00");
  const [weekdayClose, setWeekdayClose] = useState("19:00");
  const [saturdayOpen, setSaturdayOpen] = useState("09:00");
  const [saturdayClose, setSaturdayClose] = useState("17:00");

  const [plan, setPlan] = useState<TenantPlan>(initialPlan);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [refPartnerCode, setRefPartnerCode] = useState("");
  const [refInviteCode, setRefInviteCode] = useState("");
  const [referralInput, setReferralInput] = useState("");

  useEffect(() => {
    try {
      const p =
        (searchParams.get("partner") ?? "").trim().toUpperCase() ||
        (localStorage.getItem(PARTNER_REF_STORAGE_KEY) ?? "").trim().toUpperCase();
      const inv =
        (searchParams.get("invite") ?? "").trim().toUpperCase() ||
        (localStorage.getItem(INVITE_REF_STORAGE_KEY) ?? "").trim().toUpperCase();
      if (p) {
        setRefPartnerCode(p);
        setReferralInput(p);
      } else if (inv) {
        setRefInviteCode(inv);
        setReferralInput(inv);
      }
    } catch {
      // ignore
    }
  }, [searchParams]);

  const identifyUserBarbershops = useCallback(
    async (user: User) => {
      setCheckingTenants(true);
      setErrorMsg("");
      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/onboarding", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const data = await res.json();
        const list: ExistingTenantItem[] = Array.isArray(data.tenants)
          ? data.tenants
          : [];
        setMyTenants(list);

        if (user.displayName && !ownerName) {
          setOwnerName(user.displayName);
        }

        if (!forceNew && list.length === 1) {
          // Identificou exatamente 1 barbearia → redireciona direto para o painel dela!
          setRedirectingTo(list[0]);
          router.replace(`/${list[0].slug}/admin`);
          return;
        }

        if (list.length === 0 || forceNew) {
          setShowWizard(true);
        } else {
          setShowWizard(false);
        }
      } catch {
        setShowWizard(true);
      } finally {
        setCheckingTenants(false);
      }
    },
    [forceNew, ownerName, router]
  );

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
          identifyUserBarbershops(user);
        } else {
          setMyTenants([]);
          setRedirectingTo(null);
          setShowWizard(false);
        }
      });
    });
    return () => {
      if (unsub) unsub();
    };
  }, [identifyUserBarbershops]);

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
          err instanceof Error
            ? err.message
            : "Erro ao redirecionar para o Google."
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
          err instanceof Error
            ? err.message
            : "Não foi possível entrar com o Google."
        );
        setSigningIn(false);
      });
  }

  async function handleLogout() {
    if (authRef.current) {
      await signOut(authRef.current);
    }
  }

  async function handleLogoPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const b64 = await compressLogoFile(file);
      setLogoUrl(b64);
    } catch {
      setErrorMsg("Não foi possível carregar essa imagem. Tente JPG ou PNG.");
    }
  }

  function validateStepAndAdvance(nextStep: 1 | 2 | 3 | 4) {
    setErrorMsg("");
    if (nextStep > step) {
      if (step === 1) {
        if (name.trim().length < 2) {
          setErrorMsg("Informe o nome da sua barbearia.");
          return;
        }
        const s = slug || slugify(name);
        if (s.length < 3) {
          setErrorMsg("O link da barbearia precisa ter pelo menos 3 caracteres.");
          return;
        }
        if (!slug) setSlug(s);
      }
      if (step === 2) {
        if (ownerName.trim().length < 2) {
          setErrorMsg("Informe o nome completo do responsável.");
          return;
        }
        const docDigits = documentId.replace(/\D/g, "");
        if (docDigits.length !== 11 && docDigits.length !== 14) {
          setErrorMsg("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.");
          return;
        }
        if (whatsapp.replace(/\D/g, "").length < 10) {
          setErrorMsg("Informe o WhatsApp da barbearia com DDD.");
          return;
        }
      }
    }
    setStep(nextStep);
  }

  async function handleFinishOnboarding(e: React.FormEvent) {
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
          tagline,
          logoUrl,
          ownerName,
          documentId,
          whatsappPhone: whatsapp,
          address,
          bookingMode,
          weekdayOpen,
          weekdayClose,
          saturdayOpen,
          saturdayClose,
          plan,
          acceptedTerms,
          ...(referralInput.trim() ? { referralCode: referralInput.trim().toUpperCase() } : {}),
          ...(refPartnerCode ? { referredByPartnerCode: refPartnerCode } : {}),
          ...(refInviteCode ? { referredByInviteCode: refInviteCode } : {}),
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

  const selectedPlanObj =
    SAAS_PLANS.find((p) => p.id === plan) ?? SAAS_PLANS[1];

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
                Acesso &amp; Configuração
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/barbearia-prime"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:border-orange-500/50 hover:text-orange-300 transition"
            >
              Testar Demo
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Início
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {errorMsg && (
          <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!authReady || checkingTenants ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-zinc-400">
            <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
            <span>
              {checkingTenants
                ? "Identificando sua barbearia..."
                : "Carregando autenticação..."}
            </span>
          </div>
        ) : redirectingTo ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <h2 className="font-display text-2xl uppercase text-white">
              Barbearia encontrada!
            </h2>
            <p className="text-sm text-zinc-400">
              Redirecionando você para o painel de{" "}
              <strong className="text-orange-400">{redirectingTo.name}</strong>...
            </p>
          </div>
        ) : !firebaseUser ? (
          /* TELA DE LOGIN GENÉRICA */
          <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-10 text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl overflow-hidden border border-orange-500/40 bg-black mx-auto shadow-lg shadow-orange-950/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-navalhete.jpg"
                alt={SAAS_INFO.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-orange-500/15 border border-orange-500/35 text-orange-300">
                <LogIn className="w-3.5 h-3.5" />
                Login Único • Navalhete
              </span>
              <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
                Entrar ou Criar sua Barbearia
              </h1>
              <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
                Já tem barbearia no Navalhete? Identificamos sua conta e te
                levamos direto para o seu painel. É novo por aqui? Configure em
                2 minutos com <strong className="text-emerald-400">30 dias grátis</strong>.
              </p>
            </div>

            <div className="max-w-sm mx-auto space-y-3 pt-2">
              <button
                type="button"
                disabled={signingIn}
                onClick={() => handleGoogleLogin(false)}
                className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-orange-500 px-6 py-4 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 disabled:opacity-50 transition cursor-pointer shadow-xl shadow-orange-950/35"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                {signingIn ? "Conectando..." : "Entrar com Google"}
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

            <div className="pt-4 border-t border-zinc-800/80 flex flex-wrap items-center justify-center gap-4 text-xs text-zinc-500">
              <span>Quer ver antes de criar conta?</span>
              <Link
                href="/barbearia-prime"
                className="text-orange-400 font-bold hover:underline"
              >
                Testar Barbearia Modelo →
              </Link>
            </div>
          </div>
        ) : !showWizard && myTenants.length > 0 ? (
          /* SELETOR QUANDO USUÁRIO TEM 2+ BARBEARIAS */
          <div className="space-y-5">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-zinc-500">Conectado como</p>
                <p className="text-sm font-bold text-white truncate">
                  {firebaseUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 hover:text-red-400 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair
              </button>
            </div>

            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl uppercase text-white flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-orange-400" />
                    Escolha sua Barbearia
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Selecione qual painel deseja acessar agora.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWizard(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3.5 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-zinc-950 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova Barbearia
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {myTenants.map((t) => (
                  <Link
                    key={t.slug}
                    href={`/${t.slug}/admin`}
                    className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 flex items-center justify-between gap-3 hover:border-orange-500/60 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {t.name}
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        /{t.slug} • Plano {t.plan}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-orange-400 shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* WIZARD PASSO A PASSO DE CONFIGURAÇÃO DA BARBEARIA */
          <div className="space-y-5">
            {/* Conta conectada */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-emerald-400 font-semibold">
                  Conta Google conectada • 30 dias grátis liberados
                </p>
                <p className="text-xs text-zinc-300 truncate">
                  {firebaseUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-red-400 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Trocar conta
              </button>
            </div>

            {/* Indicador de passos (1..4) */}
            <div className="grid grid-cols-4 gap-2">
              {WIZARD_STEPS.map((s) => {
                const Icon = s.icon;
                const isDone = step > s.num;
                const isActive = step === s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => {
                      if (s.num < step) setStep(s.num);
                    }}
                    className={`rounded-2xl border p-2.5 sm:p-3 flex flex-col sm:flex-row items-center justify-center gap-1.5 text-center transition ${
                      isActive
                        ? "border-orange-500 bg-orange-500/15 text-orange-300"
                        : isDone
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 cursor-pointer"
                          : "border-zinc-800 bg-zinc-950 text-zinc-500"
                    }`}
                  >
                    <span className="w-6 h-6 rounded-lg bg-zinc-900/80 flex items-center justify-center shrink-0">
                      {isDone ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Icon className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span className="text-[10px] sm:text-xs font-bold leading-tight">
                      {s.num}. {s.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleFinishOnboarding}
              className="rounded-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 space-y-6 shadow-2xl"
            >
              {/* PASSO 1: IDENTIDADE DA BARBEARIA */}
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-orange-400">
                      Passo 1 de 4
                    </p>
                    <h2 className="font-display text-2xl uppercase text-white mt-0.5">
                      Identidade da sua Barbearia
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Essas informações vão aparecer no seu site de agendamento.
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
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-zinc-300">
                        Link do seu Site *
                      </label>
                      <div className="flex items-center rounded-xl border border-zinc-800 bg-zinc-900 overflow-hidden">
                        <span className="pl-3 pr-1 text-[11px] text-zinc-500 select-none">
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
                          className="flex-1 bg-transparent py-2.5 pr-3 text-sm font-mono text-orange-300 focus:outline-none min-w-0"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">
                      Frase de Destaque (Slogan)
                    </label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="Ex: Corte, barba e estilo de alto padrão."
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-300">
                      Logo da Barbearia (opcional — pode colocar depois)
                    </label>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl border border-zinc-800 bg-zinc-900 overflow-hidden flex items-center justify-center shrink-0">
                        {logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={logoUrl}
                            alt="Logo"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Scissors className="w-6 h-6 text-zinc-600" />
                        )}
                      </div>
                      <label className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-bold text-zinc-200 hover:border-orange-500/60 cursor-pointer transition">
                        <Upload className="w-4 h-4 text-orange-400" />
                        Escolher Logo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoPick}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => validateStepAndAdvance(2)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer"
                    >
                      Próximo: CPF e Dados
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PASSO 2: RESPONSÁVEL & CPF/CNPJ */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-orange-400">
                      Passo 2 de 4
                    </p>
                    <h2 className="font-display text-2xl uppercase text-white mt-0.5">
                      Responsável, CPF/CNPJ e Contato
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Usados para o contato dos seus clientes e para gerar seu contrato automaticamente quando você assinar.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-zinc-300">
                        Nome Completo do Responsável *
                      </label>
                      <input
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Seu nome completo"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-zinc-300">
                        CPF ou CNPJ *
                      </label>
                      <input
                        type="text"
                        required
                        value={documentId}
                        onChange={(e) =>
                          setDocumentId(formatCpfCnpj(e.target.value))
                        }
                        placeholder="000.000.000-00 ou 00.000.000/0001-00"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm font-mono text-white"
                      />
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
                        onChange={(e) =>
                          setWhatsapp(formatPhoneInput(e.target.value))
                        }
                        placeholder="(85) 99999-9999"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-zinc-300">
                        Endereço da Barbearia (opcional)
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Rua, nº, Bairro — Cidade/UF"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Voltar
                    </button>
                    <button
                      type="button"
                      onClick={() => validateStepAndAdvance(3)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer"
                    >
                      Próximo: Horários
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PASSO 3: FUNCIONAMENTO & HORÁRIOS */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-orange-400">
                      Passo 3 de 4
                    </p>
                    <h2 className="font-display text-2xl uppercase text-white mt-0.5">
                      Como sua Barbearia Funciona
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Você poderá ajustar dias específicos e feriados a qualquer momento nas Configurações.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-300">
                      Modo de Agendamento pelo Site
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {BOOKING_MODE_OPTIONS.map((opt) => {
                        const selected = bookingMode === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setBookingMode(opt.value)}
                            className={`text-left rounded-2xl border p-4 transition cursor-pointer space-y-1.5 ${
                              selected
                                ? "border-orange-500 bg-orange-500/12"
                                : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">
                                {opt.title}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-orange-300 shrink-0">
                                {opt.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 leading-relaxed">
                              {opt.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5">
                      <p className="text-xs font-bold text-white">
                        Segunda a Sexta
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-zinc-400">
                            Abre
                          </label>
                          <input
                            type="time"
                            value={weekdayOpen}
                            onChange={(e) => setWeekdayOpen(e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-zinc-400">
                            Fecha
                          </label>
                          <input
                            type="time"
                            value={weekdayClose}
                            onChange={(e) => setWeekdayClose(e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5">
                      <p className="text-xs font-bold text-white">Sábado</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-zinc-400">
                            Abre
                          </label>
                          <input
                            type="time"
                            value={saturdayOpen}
                            onChange={(e) => setSaturdayOpen(e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] text-zinc-400">
                            Fecha
                          </label>
                          <input
                            type="time"
                            value={saturdayClose}
                            onChange={(e) => setSaturdayClose(e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-white"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Voltar
                    </button>
                    <button
                      type="button"
                      onClick={() => validateStepAndAdvance(4)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition cursor-pointer"
                    >
                      Próximo: Plano &amp; Ativação
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* PASSO 4: PLANO & ATIVAÇÃO 30 DIAS GRÁTIS */}
              {step === 4 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400">
                      Passo 4 de 4 — Último Passo!
                    </p>
                    <h2 className="font-display text-2xl uppercase text-white mt-0.5">
                      Escolha seu Plano e Ative 30 Dias Grátis
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Você não paga nada hoje. Só paga após os 30 dias se aprovar!
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {SAAS_PLANS.map((p) => {
                      const selected = plan === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlan(p.id as TenantPlan)}
                          className={`text-left rounded-2xl border p-4 transition cursor-pointer space-y-1 ${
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
                          <p className="text-lg font-bold text-orange-400">
                            {p.priceLabel}
                            <span className="text-[11px] text-zinc-400 font-normal">
                              {p.period}
                            </span>
                          </p>
                          <p className="text-[11px] text-zinc-400 leading-snug">
                            {p.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Código de Parceiro / Indicação (opcional) */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
                    <label className="text-xs font-bold text-zinc-200 block">
                      Alguém indicou o sistema Navalhete para você? Coloque o código aqui (opcional)
                    </label>
                    <input
                      type="text"
                      value={referralInput}
                      onChange={(e) =>
                        setReferralInput(
                          e.target.value
                            .toUpperCase()
                            .replace(/[^A-Z0-9_-]/g, "")
                        )
                      }
                      placeholder="Ex: MARCOS123 ou NV-SHOP1A"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm font-mono uppercase text-orange-300 placeholder:text-zinc-600"
                    />
                  </div>

                  {/* Resumo */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 text-xs space-y-1.5">
                    <p className="font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                      Resumo do Cadastro
                    </p>
                    <p className="text-zinc-300">
                      <strong>Barbearia:</strong> {name} (
                      <span className="text-orange-300 font-mono">
                        /{slug || slugify(name)}
                      </span>
                      )
                    </p>
                    <p className="text-zinc-300">
                      <strong>Responsável:</strong> {ownerName} •{" "}
                      <span className="font-mono">{documentId}</span>
                    </p>
                    <p className="text-emerald-300 font-semibold">
                      Licença inicial: 30 dias grátis • Plano após teste:{" "}
                      {selectedPlanObj.name} ({selectedPlanObj.priceLabel}/mês)
                    </p>
                  </div>

                  {/* Aceite dos Termos */}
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

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Voltar
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !acceptedTerms}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition cursor-pointer shadow-xl shadow-emerald-950/35"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Gift className="w-4 h-4" />
                      )}
                      {submitting
                        ? "Criando barbearia..."
                        : "Ativar 30 Dias Grátis Agora"}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
