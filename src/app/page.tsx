import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Clock,
  Crown,
  ExternalLink,
  Flame,
  MessageCircle,
  Scissors,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { SAAS_INFO, SAAS_PLANS } from "@/config/barbershop";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";

const STATS = [
  { value: "24h", label: "Recepção aberta" },
  { value: "20s", label: "Para agendar" },
  { value: "0%", label: "Taxa por corte" },
  { value: "100%", label: "No seu celular" },
];

const PAIN_POINTS = [
  {
    before: "Parar o corte para responder WhatsApp",
    after: "Cliente marca sozinho em segundos",
  },
  {
    before: "Não saber quanto sobrou limpo no mês",
    after: "Lucro real já descontando as taxas",
  },
  {
    before: "Cliente bom sumir sem você notar",
    after: "Alerta automático para trazer de volta",
  },
  {
    before: "Caderno bagunçado e horário duplicado",
    after: "Agenda blindada na palma da mão",
  },
];

const BENEFITS = [
  {
    icon: CalendarCheck,
    title: "Agenda Cheia 24h",
    description: "Link pronto na bio. Sem baixar app, sem criar senha.",
  },
  {
    icon: TrendingUp,
    title: "Lucro Real no Bolso",
    description: "Bruto, taxas da maquininha e valor líquido na hora.",
  },
  {
    icon: Crown,
    title: "Ranking de Fiéis",
    description: "Veja quem mais corta e premie seus melhores clientes.",
  },
  {
    icon: Clock,
    title: "Do Seu Jeito",
    description: "Aprovação direta na agenda ou solicitação no WhatsApp.",
  },
  {
    icon: Scissors,
    title: "Vitrine Com Sua Marca",
    description: "Sua logo, suas fotos, seus cortes e seus preços.",
  },
  {
    icon: Users,
    title: "Equipe Alinhada",
    description: "Cada barbeiro com acesso rápido à própria rotina.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Ative sua página",
    desc: "Sua logo, serviços e horários no ar em minutos.",
  },
  {
    num: "02",
    title: "Coloque o link na bio",
    desc: "Cliente escolhe o corte e reserva em 20 segundos.",
  },
  {
    num: "03",
    title: "Fature no controle",
    desc: "Cadeira cheia, caixa limpo e clientes voltando.",
  },
];

export default function SaaSLandingPage() {
  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-[#0a0a0b] text-zinc-100 overflow-x-hidden">
      {/* Header fixo */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/#inicio" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-orange-500/45 bg-black flex items-center justify-center shadow-lg shadow-orange-950/40 group-hover:scale-105 transition">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-navalho.jpg"
                alt={SAAS_INFO.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-display text-xl uppercase tracking-wider text-white block leading-none">
                {SAAS_INFO.name}
              </span>
              <span className="text-[10px] uppercase tracking-widest text-orange-400 font-semibold">
                Barbearia no Controle
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <a href="#transformacao" className="hover:text-white transition">
              Antes & Depois
            </a>
            <a href="#beneficios" className="hover:text-white transition">
              Recursos
            </a>
            <a href="#demo" className="hover:text-white transition">
              Demo
            </a>
            <a href="#planos" className="hover:text-white transition">
              Planos
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/master"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-orange-500/50 hover:text-white transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
              Entrar
            </Link>
            <Link
              href="/barbearia-prime"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-lg shadow-orange-950/30"
            >
              Testar Agora
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* SESSÃO 1: HERO CINEMATOGRÁFICO COM LOGO CAVEIRA EM FADE NO FUNDO */}
        <section className="relative overflow-hidden border-b border-zinc-800/70 min-h-[78vh] flex items-center">
          {/* Glow laranja animado */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(249,115,22,0.20),_transparent_62%)] animate-pulse-glow pointer-events-none" />

          {/* Logo gigante em fade suave por baixo das palavras */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          >
            <div className="animate-hero-logo-fade relative w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] lg:w-[560px] lg:h-[560px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-navalho.jpg"
                alt=""
                className="hero-backdrop-logo w-full h-full object-contain rounded-full opacity-25 sm:opacity-30 mix-blend-lighten select-none animate-gentle-float"
                style={{
                  maskImage:
                    "radial-gradient(circle, rgba(0,0,0,1) 42%, rgba(0,0,0,0) 76%)",
                  WebkitMaskImage:
                    "radial-gradient(circle, rgba(0,0,0,1) 42%, rgba(0,0,0,0) 76%)",
                }}
              />
            </div>
          </div>

          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 sm:py-28 relative z-10 text-center space-y-7">
            <div className="animate-fade-in-up inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-zinc-950/75 backdrop-blur-md px-4 py-1.5 text-xs font-semibold text-orange-300 shadow-lg">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              Sua recepção 24h na palma da mão
            </div>

            <h1
              className="animate-fade-in-up font-display text-5xl sm:text-6xl lg:text-7xl uppercase tracking-wide text-white leading-[0.98] drop-shadow-[0_6px_28px_rgba(0,0,0,0.75)]"
              style={{ animationDelay: "120ms" }}
            >
              Agenda lotada.{" "}
              <span className="text-orange-400">Caixa no bolso.</span>
            </h1>

            <p
              className="animate-fade-in-up text-base sm:text-xl text-zinc-200 max-w-xl mx-auto leading-relaxed font-medium"
              style={{ animationDelay: "240ms" }}
            >
              Seu cliente agenda em 20 segundos. Você vê seu lucro real e foca só na tesoura.
            </p>

            <div
              className="animate-fade-in-up flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2"
              style={{ animationDelay: "360ms" }}
            >
              <Link
                href="/barbearia-prime"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-8 py-4 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 hover:scale-[1.02] active:scale-[0.99] transition shadow-2xl shadow-orange-950/50"
              >
                Ver na Prática
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#planos"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-950/80 backdrop-blur-md px-8 py-4 text-sm font-bold text-zinc-100 hover:border-orange-500/60 hover:text-orange-300 transition"
              >
                Ver Planos
              </a>
            </div>
          </div>
        </section>

        {/* SESSÃO 2: FAIXA DE NÚMEROS DE IMPACTO */}
        <section className="border-b border-zinc-800/70 bg-zinc-950/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-4">
            {STATS.map((s, idx) => (
              <div
                key={s.label}
                className="animate-fade-in-up rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 text-center hover:border-orange-500/40 transition"
                style={{ animationDelay: `${idx * 80}ms` }}
              >
                <p className="font-display text-4xl sm:text-5xl font-bold text-orange-400 leading-none">
                  {s.value}
                </p>
                <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold mt-2">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SESSÃO 3: ANTES × DEPOIS (ULTRA DIRETO) */}
        <section id="transformacao" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-400">
              Antes × Depois
            </p>
            <h2 className="font-display text-3xl sm:text-5xl uppercase tracking-wide text-white">
              Menos correria. Mais lucro.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PAIN_POINTS.map((item, idx) => (
              <div
                key={item.before}
                className="animate-fade-in-up rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-6 space-y-2.5 hover:border-orange-500/45 hover:-translate-y-0.5 transition"
                style={{ animationDelay: `${idx * 90}ms` }}
              >
                <p className="text-xs text-zinc-500 line-through decoration-red-500/70">
                  {item.before}
                </p>
                <p className="text-base font-bold text-white flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  {item.after}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SESSÃO 4: 6 PODERES (CURTO E VISUAL) */}
        <section id="beneficios" className="scroll-mt-20 border-y border-zinc-800/70 bg-zinc-950/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
            <div className="text-center space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-400">
                Tudo no mesmo lugar
              </p>
              <h2 className="font-display text-3xl sm:text-5xl uppercase tracking-wide text-white">
                Feito para lotar sua cadeira
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {BENEFITS.map((feat, idx) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="animate-fade-in-up group rounded-2xl border border-zinc-800/90 bg-zinc-950/90 p-6 space-y-3 hover:border-orange-500/50 hover:-translate-y-1 transition shadow-lg shadow-black/20"
                    style={{ animationDelay: `${idx * 70}ms` }}
                  >
                    <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/25 text-orange-400 flex items-center justify-center group-hover:bg-orange-500 group-hover:text-zinc-950 transition">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-2xl uppercase tracking-wide text-white">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SESSÃO 5: DESTAQUE VISUAL DA MARCA + DEMO INTERATIVA */}
        <section id="demo" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Showcase da Logo Grande */}
            <div className="lg:col-span-5 flex flex-col items-center text-center space-y-5">
              <div className="relative group">
                <div className="absolute -inset-3 rounded-full bg-orange-500/20 blur-2xl group-hover:bg-orange-500/30 transition animate-pulse-glow" />
                <div className="relative w-56 h-56 sm:w-64 sm:h-64 rounded-3xl overflow-hidden border-2 border-orange-500/50 bg-black shadow-2xl shadow-orange-950/50 animate-gentle-float">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo-navalho.jpg"
                    alt={`Logo ${SAAS_INFO.name}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <p className="font-display text-2xl uppercase tracking-wider text-white">
                  Estilo que chama atenção
                </p>
                <p className="text-xs text-zinc-400 max-w-xs">
                  Sua barbearia com presença de marca grande desde o primeiro clique.
                </p>
              </div>
            </div>

            {/* Card Interativo Demo */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-6 sm:p-7 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden border border-orange-500/40 bg-black shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/logo-prime-club.jpg"
                        alt="Barbearia Prime Club"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <p className="font-display text-xl uppercase tracking-wide text-white">
                        Barbearia Prime Club
                      </p>
                      <p className="text-[11px] text-emerald-400 font-semibold">
                        ● Demonstração liberada agora
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30">
                    <Smartphone className="w-3 h-3" />
                    Teste Grátis
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <Link
                    href="/barbearia-prime"
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 hover:border-orange-500/60 transition group"
                  >
                    <div>
                      <p className="text-sm font-bold text-white group-hover:text-orange-300 transition">
                        1. Vitrine da Barbearia
                      </p>
                      <p className="text-xs text-zinc-400">
                        Serviços, fotos e horários ao vivo
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-zinc-500 group-hover:text-orange-400 shrink-0" />
                  </Link>

                  <Link
                    href="/barbearia-prime/agendar"
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 hover:border-orange-500/60 transition group"
                  >
                    <div>
                      <p className="text-sm font-bold text-white group-hover:text-orange-300 transition">
                        2. Agendamento Rápido
                      </p>
                      <p className="text-xs text-zinc-400">
                        Experiência do cliente em 20 segundos
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-zinc-500 group-hover:text-orange-400 shrink-0" />
                  </Link>

                  <Link
                    href="/barbearia-prime/admin"
                    className="flex items-center justify-between gap-3 rounded-xl border border-orange-500/40 bg-orange-500/10 p-4 hover:bg-orange-500/15 transition group"
                  >
                    <div>
                      <p className="text-sm font-bold text-white group-hover:text-orange-300 transition">
                        3. Painel do Dono (Acesso Livre)
                      </p>
                      <p className="text-xs text-zinc-300">
                        Entre direto sem senha e explore tudo
                      </p>
                    </div>
                    <Zap className="w-4 h-4 text-orange-400 shrink-0" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SESSÃO 6: 3 PASSOS */}
        <section className="border-y border-zinc-800/70 bg-zinc-950/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
            <div className="text-center space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-400">
                Rápido de verdade
              </p>
              <h2 className="font-display text-3xl sm:text-5xl uppercase tracking-wide text-white">
                No ar em 3 passos
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {STEPS.map((step, idx) => (
                <div
                  key={step.num}
                  className="animate-fade-in-up rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-2 hover:border-orange-500/40 transition"
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  <span className="font-display text-4xl font-bold text-orange-500">
                    {step.num}
                  </span>
                  <h3 className="font-display text-xl uppercase tracking-wide text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm text-zinc-400">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SESSÃO 7: PLANOS */}
        <section id="planos" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-400">
              Menos que 2 cortes no mês
            </p>
            <h2 className="font-display text-3xl sm:text-5xl uppercase tracking-wide text-white">
              Planos sem surpresa
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {SAAS_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 border transition hover:-translate-y-1 ${
                  plan.highlight
                    ? "border-orange-500 bg-gradient-to-b from-orange-500/12 via-zinc-950 to-zinc-950 shadow-2xl shadow-orange-950/25"
                    : "border-zinc-800 bg-zinc-950/85 hover:border-zinc-700"
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-2xl uppercase tracking-wide text-white">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">{plan.description}</p>
                    </div>
                    {"badge" in plan && plan.badge && (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-orange-500 text-zinc-950 shrink-0">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 border-y border-zinc-800/80 py-4">
                    <span className="font-display text-5xl font-bold text-white leading-none">
                      {plan.priceLabel}
                    </span>
                    <span className="text-xs text-zinc-400">{plan.period}</span>
                  </div>

                  <ul className="space-y-2.5 text-sm text-zinc-300">
                    {plan.features.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={`https://wa.me/55${SAAS_INFO.contactWhatsapp}?text=${encodeURIComponent(
                    `Olá! Quero ativar o plano ${plan.name} do ${SAAS_INFO.name} na minha barbearia!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-xs font-extrabold uppercase tracking-wider transition ${
                    plan.highlight
                      ? "bg-orange-500 text-zinc-950 hover:bg-orange-400"
                      : "border border-zinc-700 bg-zinc-900 text-white hover:border-orange-500/60 hover:text-orange-300"
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  Quero Este Plano
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* SESSÃO 8: FECHAMENTO */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
          <div className="rounded-3xl border border-orange-500/35 bg-gradient-to-r from-orange-500/15 via-zinc-950 to-zinc-950 p-8 sm:p-12 text-center space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-orange-400">
              <Sparkles className="w-4 h-4" />
              Sua vez de crescer
            </div>
            <h2 className="font-display text-3xl sm:text-5xl uppercase tracking-wide text-white">
              Coloque sua barbearia em outro nível hoje
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/barbearia-prime/admin"
                className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-7 py-4 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-xl shadow-orange-950/35"
              >
                Abrir Painel Demo Agora
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`https://wa.me/55${SAAS_INFO.contactWhatsapp}?text=${encodeURIComponent(
                  `Olá! Vi o ${SAAS_INFO.name} e quero colocar na minha barbearia.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-6 py-4 text-xs font-bold text-zinc-100 hover:border-orange-500/60 transition"
              >
                <MessageCircle className="w-4 h-4 text-orange-400" />
                Chamar no WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
