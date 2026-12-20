import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  CloudUpload,
  CreditCard,
  Crown,
  ExternalLink,
  MessageCircle,
  Scissors,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { DEVELOPER_INFO, SAAS_INFO, SAAS_PLANS } from "@/config/barbershop";
import { SiteFooter } from "@/components/SiteFooter";

const FEATURES = [
  {
    icon: CalendarCheck,
    title: "Agenda Inteligente + WhatsApp",
    description:
      "Seus clientes escolhem serviço, barbeiro e horário sem precisar de login. A mensagem já chega padronizada no WhatsApp e o painel faz o parse automático com 1 clique.",
  },
  {
    icon: BarChart3,
    title: "Financeiro Bruto, Líquido e Taxas",
    description:
      "Cadastre métodos de pagamento (Pix, Débito, Crédito, Dinheiro) com taxas precisas (ex: 0,37%) e acompanhe no dashboard o lucro bruto, taxas descontadas e líquido real.",
  },
  {
    icon: Crown,
    title: "Ranking de Clientes Fiéis + Inativos",
    description:
      "Descubra quem mais cortou na semana, mês ou ano (somente cortes pagos) e receba avisos visuais de clientes que não voltam há X meses com mensagem pronta no WhatsApp.",
  },
  {
    icon: Scissors,
    title: "Multi-serviços e Horários Livres",
    description:
      "Combine vários serviços no mesmo atendimento somando valores, estenda duração personalizada e copie a lista de horários livres do dia pronta para enviar no WhatsApp.",
  },
  {
    icon: CloudUpload,
    title: "Backup JSON, Google Drive e Diário",
    description:
      "Exporte e restaure todo o histórico, clientes e configurações em JSON, salve direto no seu Google Drive e conte com snapshots automáticos diários na nuvem.",
  },
  {
    icon: ShieldCheck,
    title: "Isolamento Total + PWA iOS/Android",
    description:
      "Cada barbearia tem sua própria URL (/sua-barbearia), banco isolado, login Google autorizado e painel instalável como app no iPhone (Safari) e Android.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Criamos o espaço da sua barbearia",
    desc: "Você recebe sua URL exclusiva (/sua-barbearia), página de agendamento e painel administrativo isolado.",
  },
  {
    num: "02",
    title: "Personalize serviços, equipe e horários",
    desc: "Adicione logo, fotos na galeria, serviços, barbeiros, taxas de cartão e mensagens automáticas com macros.",
  },
  {
    num: "03",
    title: "Coloque o link na bio e gerencie no celular",
    desc: "Clientes agendam pelo link sem burocracia e você controla agenda, pagamentos e fidelidade em tempo real.",
  },
];

export default function SaaSLandingPage() {
  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-[#0a0a0b] text-zinc-100">
      {/* Header fixo */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/#inicio" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-orange-500/40 bg-black flex items-center justify-center shadow-lg shadow-orange-950/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-barberflow.jpg"
                alt={SAAS_INFO.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-display text-xl uppercase tracking-wider text-white block leading-none">
                {SAAS_INFO.name}
              </span>
              <span className="text-[10px] uppercase tracking-widest text-orange-400 font-semibold">
                Gestão para Barbearias
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <a href="#recursos" className="hover:text-white transition">
              Recursos
            </a>
            <a href="#como-funciona" className="hover:text-white transition">
              Como Funciona
            </a>
            <a href="#planos" className="hover:text-white transition">
              Planos e Valores
            </a>
            <Link
              href="/barbearia-prime"
              className="text-orange-400 hover:text-orange-300 transition"
            >
              Demo ao Vivo
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/master"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-semibold text-zinc-300 hover:border-orange-500/50 hover:text-white transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
              Master
            </Link>
            <Link
              href="/barbearia-prime"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-lg shadow-orange-950/40"
            >
              Testar Demo
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-zinc-800/70">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(249,115,22,0.16),_transparent_60%)] pointer-events-none" />
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold text-orange-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  Plataforma Multi-Barbearias • 100% na Nuvem
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl uppercase tracking-wide text-white leading-[1.05]">
                  Controle total da sua{" "}
                  <span className="text-orange-400">barbearia</span> no celular
                </h1>

                <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  Site exclusivo com sua marca, agendamento online integrado ao WhatsApp,
                  dashboard financeiro com cálculo de taxas, ranking de clientes fiéis e
                  backup automático — tudo pronto em minutos.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                  <Link
                    href="/barbearia-prime"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-xl shadow-orange-950/40"
                  >
                    Ver Barbearia Modelo ao Vivo
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#planos"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/90 px-6 py-3.5 text-sm font-bold text-zinc-100 hover:border-orange-500/60 hover:text-orange-300 transition"
                  >
                    Ver Planos e Valores
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-3 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Sem taxa por agendamento
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Funciona no iPhone e Android
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Dados 100% isolados por loja
                  </span>
                </div>
              </div>

              {/* Card interativo de demonstração de URLs */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-6 shadow-2xl shadow-black/60 space-y-5">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-xl overflow-hidden border border-orange-500/40 bg-black shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/logo-prime-club.jpg"
                          alt="Barbearia Prime Club"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">
                          Barbearia Prime Club
                        </p>
                        <p className="text-[11px] text-emerald-400 font-medium">
                          ● Demo interativa com dados reais
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30">
                      Online
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <Link
                      href="/barbearia-prime"
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 hover:border-orange-500/50 transition group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white group-hover:text-orange-300 transition">
                          Landing Page da Barbearia
                        </p>
                        <p className="text-[11px] text-zinc-400 font-mono truncate">
                          /barbearia-prime
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-zinc-500 group-hover:text-orange-400 shrink-0" />
                    </Link>

                    <Link
                      href="/barbearia-prime/agendar"
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 hover:border-orange-500/50 transition group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white group-hover:text-orange-300 transition">
                          Agendamento + Meus Horários
                        </p>
                        <p className="text-[11px] text-zinc-400 font-mono truncate">
                          /barbearia-prime/agendar
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-zinc-500 group-hover:text-orange-400 shrink-0" />
                    </Link>

                    <Link
                      href="/barbearia-prime/admin"
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 hover:border-orange-500/50 transition group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white group-hover:text-orange-300 transition">
                          Painel Administrativo (PWA)
                        </p>
                        <p className="text-[11px] text-zinc-400 font-mono truncate">
                          /barbearia-prime/admin
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-zinc-500 group-hover:text-orange-400 shrink-0" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 p-2.5">
                      <p className="text-base font-extrabold text-orange-400">40+</p>
                      <p className="text-[10px] text-zinc-400">Atendimentos</p>
                    </div>
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 p-2.5">
                      <p className="text-base font-extrabold text-emerald-400">16</p>
                      <p className="text-[10px] text-zinc-400">Clientes</p>
                    </div>
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 p-2.5">
                      <p className="text-base font-extrabold text-white">6</p>
                      <p className="text-[10px] text-zinc-400">Serviços</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Recursos */}
        <section id="recursos" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
              Tudo que uma barbearia moderna precisa
            </p>
            <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
              Recursos feitos para o dia a dia na cadeira
            </h2>
            <p className="text-sm text-zinc-400">
              Pensado junto com barbeiros reais para eliminar papel, evitar furos na agenda e aumentar o faturamento.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-6 space-y-3 hover:border-orange-500/45 transition shadow-lg shadow-black/30"
                >
                  <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/25 text-orange-400 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl uppercase tracking-wide text-white">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Como Funciona */}
        <section id="como-funciona" className="scroll-mt-20 border-y border-zinc-800/70 bg-zinc-950/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-10">
            <div className="text-center space-y-2 max-w-xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
                Simples e rápido
              </p>
              <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
                Como funciona na prática
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STEPS.map((step) => (
                <div
                  key={step.num}
                  className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-3"
                >
                  <span className="font-display text-3xl font-bold text-orange-500/80">
                    {step.num}
                  </span>
                  <h3 className="text-base font-bold text-white">{step.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Planos e Valores */}
        <section id="planos" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
              Investimento transparente
            </p>
            <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
              Planos para cada fase da sua barbearia
            </h2>
            <p className="text-sm text-zinc-400">
              Mensalidade fixa, sem comissão por corte e sem fidelidade. Comece hoje mesmo.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {SAAS_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 border transition ${
                  plan.highlight
                    ? "border-orange-500 bg-gradient-to-b from-orange-500/12 via-zinc-950 to-zinc-950 shadow-2xl shadow-orange-950/30"
                    : "border-zinc-800 bg-zinc-950/80 hover:border-zinc-700"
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

                <div className="space-y-2.5 pt-2">
                  <a
                    href={DEVELOPER_INFO.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold uppercase tracking-wider transition ${
                      plan.highlight
                        ? "bg-orange-500 text-zinc-950 hover:bg-orange-400"
                        : "border border-zinc-700 bg-zinc-900 text-white hover:border-orange-500/60 hover:text-orange-300"
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    Quero o Plano {plan.name}
                  </a>
                  <Link
                    href="/barbearia-prime"
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-orange-300 py-1.5 transition"
                  >
                    Explorar demonstração gratuita
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Final */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
          <div className="rounded-3xl border border-orange-500/30 bg-gradient-to-r from-orange-500/15 via-zinc-950 to-zinc-950 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400">
                <Users className="w-4 h-4" />
                Teste agora sem compromisso
              </div>
              <h2 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-white">
                Veja como sua barbearia vai ficar no {SAAS_INFO.name}
              </h2>
              <p className="text-sm text-zinc-400 max-w-xl">
                Navegue pela <strong className="text-zinc-200">Barbearia Prime Club</strong> — nossa barbearia modelo já preenchida com serviços, barbeiros, agenda, clientes e dashboard financeiro.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Link
                href="/barbearia-prime"
                className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition"
              >
                Abrir Barbearia Demo
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/master"
                className="inline-flex items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 py-3.5 text-xs font-bold text-zinc-200 hover:border-orange-500/60 transition"
              >
                <CreditCard className="w-4 h-4 text-orange-400" />
                Painel Master
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
