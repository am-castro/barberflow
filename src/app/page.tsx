import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  Flame,
  Handshake,
  MessageCircle,
  Scissors,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { SAAS_INFO, SAAS_PLANS } from "@/config/barbershop";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";

const PAIN_POINTS = [
  {
    before: "Para o corte no meio para responder \"tem horário hoje?\"",
    after: "O cliente vê seus horários livres na hora e agenda sozinho em 20 segundos.",
  },
  {
    before: "Fim do mês e você não sabe quanto realmente sobrou no bolso.",
    after: "Caixa em tempo real já descontando as taxas de Pix, débito e crédito.",
  },
  {
    before: "Cliente bom corta 2 vezes, some e você nem percebe.",
    after: "O Navalhete avisa quem sumiu há meses e já monta a mensagem para trazer ele de volta.",
  },
  {
    before: "Caderno rasurado, horário duplicado e cliente esperando fora de hora.",
    after: "Agenda organizada no seu celular com bloqueio automático de horários ocupados.",
  },
];

const BENEFITS = [
  {
    icon: CalendarCheck,
    title: "Agenda Cheia Sem Interromper Seu Corte",
    description:
      "Coloque o link da sua barbearia na bio do Instagram e no WhatsApp. Seu cliente escolhe o serviço, o barbeiro e o horário — sem baixar aplicativo e sem criar senha.",
  },
  {
    icon: TrendingUp,
    title: "Dinheiro Limpo no Bolso, Sem Surpresas",
    description:
      "Saiba exatamente quanto faturou no dia, na semana ou no mês, quanto pagou em taxas da maquininha e qual foi o seu lucro real. Chega de trabalhar no escuro.",
  },
  {
    icon: Crown,
    title: "Clientes Fiéis Voltando Todo Mês",
    description:
      "Descubra na hora quem são os clientes que mais cortam com você para criar mimos e fidelizar — e resgate com 1 clique quem não aparece há tempos.",
  },
  {
    icon: Clock,
    title: "Do Seu Jeito: Direto ou Pelo WhatsApp",
    description:
      "Prefere aprovar cada pedido com 1 toque ou receber tudo organizado no WhatsApp? Você escolhe o estilo que combina melhor com a rotina da sua barbearia.",
  },
  {
    icon: Scissors,
    title: "Sua Marca, Suas Fotos, Sua Vitrine 24h",
    description:
      "Apresente seus cortes, degradês, barbas e preços em uma página linda com a sua logo — aberta 24 horas por dia, pronta para transformar seguidores em clientes.",
  },
  {
    icon: Users,
    title: "Equipe Alinhada e Horários Sob Controle",
    description:
      "Libere o acesso para seus barbeiros acompanharem a própria agenda, combine vários serviços no mesmo atendimento e copie os horários livres do dia em 1 toque.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Sua vitrine pronta em minutos",
    desc: "Colocamos sua logo, seus serviços, seus preços, sua equipe e o endereço da sua barbearia no ar com um link exclusivo e fácil de lembrar.",
  },
  {
    num: "02",
    title: "Coloque o link na bio e no WhatsApp",
    desc: "Seus clientes clicam, escolhem o corte e reservam o horário na hora — mesmo de madrugada, enquanto você descansa.",
  },
  {
    num: "03",
    title: "Cadeira cheia e caixa sob controle",
    desc: "Você acompanha tudo pelo celular, sabe quais dias mais bombam, quanto lucrou de verdade e mantém seus clientes sempre voltando.",
  },
];

export default function SaaSLandingPage() {
  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-[#0a0a0b] text-zinc-100">
      {/* Header fixo */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/#inicio" className="flex items-center gap-2.5 group min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-orange-500/40 bg-black flex items-center justify-center shadow-lg shadow-orange-950/40 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-navalhete.jpg"
                alt={SAAS_INFO.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="font-display text-xl uppercase tracking-wider text-white block leading-none">
                {SAAS_INFO.name}
              </span>
              <span className="block mt-1 text-[10px] leading-tight uppercase tracking-wider text-orange-400 font-semibold truncate">
                Gestão para Barbearias
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <a href="#beneficios" className="hover:text-white transition">
              Por que o Navalhete
            </a>
            <a href="#planos" className="hover:text-white transition">
              Planos
            </a>
            <a href="#garantia" className="hover:text-white transition">
              30 Dias Grátis
            </a>
            <Link
              href="/parceiros"
              className="hover:text-emerald-400 transition"
            >
              Parceiros
            </Link>
            <Link
              href="/barbearia-prime"
              className="text-orange-400 hover:text-orange-300 transition"
            >
              Ver Barbearia Modelo
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/barbearia-prime"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:border-orange-500/60 hover:text-orange-300 transition"
            >
              Testar
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-lg shadow-orange-950/30"
            >
              Entrar
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-zinc-800/70">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(249,115,22,0.18),_transparent_62%)] animate-pulse-glow pointer-events-none" />

          {/* Logo grande da caveira aparecendo em fade suave por baixo do Hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-start lg:pl-12 overflow-hidden"
          >
            <div className="animate-hero-logo-fade relative w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] lg:w-[520px] lg:h-[520px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-navalhete.jpg"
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

          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-6 text-center lg:text-left animate-fade-in-up">
                <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/35 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold text-orange-300">
                  <Flame className="w-3.5 h-3.5" />
                  Chega de perder cliente no WhatsApp enquanto corta cabelo
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl uppercase tracking-wide text-white leading-[1.04]">
                  Sua barbearia com{" "}
                  <span className="text-orange-400">agenda lotada</span> e caixa no
                  controle
                </h1>

                <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  O <strong className="text-white">{SAAS_INFO.name}</strong> transforma seu celular em uma recepção 24 horas: seu cliente marca o corte em segundos, você vê seu lucro real já descontando taxas e traz de volta automaticamente quem sumiu da cadeira.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                  <Link
                    href="/barbearia-prime"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-xl shadow-orange-950/35"
                  >
                    Ver na Prática (Barbearia Modelo)
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href="#planos"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/90 px-6 py-3.5 text-sm font-bold text-zinc-100 hover:border-orange-500/60 hover:text-orange-300 transition"
                  >
                    Conhecer Planos
                  </a>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-3 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Zero comissão por corte
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Pronto para usar hoje mesmo
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Funciona em qualquer celular
                  </span>
                </div>
              </div>

              {/* Card interativo da barbearia modelo */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-6 shadow-2xl shadow-black/50 space-y-5">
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
                        <p className="text-sm font-bold text-white">
                          Barbearia Prime Club
                        </p>
                        <p className="text-[11px] text-emerald-400 font-medium">
                          ● Aberta para você testar agora
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30">
                      Ao Vivo
                    </span>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Clique e veja exatamente como seus clientes vão enxergar a sua barbearia e como fica fácil controlar sua agenda:
                  </p>

                  <div className="space-y-2.5">
                    <Link
                      href="/barbearia-prime"
                      className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 hover:border-orange-500/50 transition group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white group-hover:text-orange-300 transition">
                          1. Vitrine da Barbearia
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          Logo, serviços, fotos dos cortes e horários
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
                          2. Agendamento em 20 Segundos
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          Sem login, sem senha, direto pelo telefone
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
                          3. Painel do Dono e Equipe
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          Faturamento, taxas, ranking de clientes e agenda
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-zinc-500 group-hover:text-orange-400 shrink-0" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 p-2.5">
                      <p className="text-base font-extrabold text-orange-400">24h</p>
                      <p className="text-[10px] text-zinc-400">Agendando</p>
                    </div>
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 p-2.5">
                      <p className="text-base font-extrabold text-emerald-400">0%</p>
                      <p className="text-[10px] text-zinc-400">Comissão</p>
                    </div>
                    <div className="rounded-xl bg-zinc-900/80 border border-zinc-800/80 p-2.5">
                      <p className="text-base font-extrabold text-white">20s</p>
                      <p className="text-[10px] text-zinc-400">Para marcar</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Antes e Depois */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 space-y-8">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
              A diferença no seu dia a dia
            </p>
            <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
              Deixe a correria para trás e foque na tesoura
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PAIN_POINTS.map((item) => (
              <div
                key={item.before}
                className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-5 space-y-3"
              >
                <p className="text-xs text-zinc-500 line-through decoration-red-500/60">
                  {item.before}
                </p>
                <p className="text-sm font-semibold text-white flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item.after}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Benefícios */}
        <section id="beneficios" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
              Feito para quem vive de barbearia
            </p>
            <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
              Tudo que faz sua barbearia faturar mais
            </h2>
            <p className="text-sm text-zinc-400">
              Mais organização, mais clientes voltando e zero dor de cabeça no fechamento do caixa.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {BENEFITS.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-zinc-800/90 bg-zinc-950/80 p-6 space-y-3 hover:border-orange-500/45 transition shadow-lg shadow-black/20"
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
                Sem complicação
              </p>
              <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
                Em 3 passos sua barbearia já está no ar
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
              Preço de Lançamento • 30 Dias Grátis para Testar
            </p>
            <h2 className="font-display text-3xl sm:text-4xl uppercase tracking-wide text-white">
              Escolha o plano ideal para a sua barbearia
            </h2>
            <p className="text-sm text-zinc-400">
              Use 30 dias grátis sem compromisso. Depois, pague via Pix ou Cartão recorrente (Mercado Pago) sem fidelidade e sem comissão por corte.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {SAAS_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 border transition ${
                  plan.highlight
                    ? "border-orange-500 bg-gradient-to-b from-orange-500/12 via-zinc-950 to-zinc-950 shadow-2xl shadow-orange-950/25"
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

                  <div className="flex items-baseline gap-2 border-y border-zinc-800/80 py-4">
                    <span className="font-display text-5xl font-bold text-white leading-none">
                      {plan.priceLabel}
                    </span>
                    <span className="text-xs text-zinc-400">{plan.period}</span>
                    {"originalPriceLabel" in plan && (
                      <span className="text-sm text-zinc-500 line-through ml-1">
                        {plan.originalPriceLabel}
                      </span>
                    )}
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
                  <Link
                    href={`/login?plano=${plan.id}`}
                    className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold uppercase tracking-wider transition ${
                      plan.highlight
                        ? "bg-orange-500 text-zinc-950 hover:bg-orange-400"
                        : "border border-zinc-700 bg-zinc-900 text-white hover:border-orange-500/60 hover:text-orange-300"
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Quero na Minha Barbearia
                  </Link>
                  <Link
                    href="/barbearia-prime"
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-orange-300 py-1.5 transition"
                  >
                    Ver demonstração ao vivo
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Política de Reembolso — Garantia de 1 Mês (30 dias) */}
        <section
          id="garantia"
          className="scroll-mt-24 max-w-6xl mx-auto px-4 sm:px-6 py-10"
        >
          <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/12 via-zinc-950 to-zinc-950 p-7 sm:p-10 flex flex-col md:flex-row items-center gap-6 shadow-2xl shadow-emerald-950/20">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-9 h-9 sm:w-11 sm:h-11" />
            </div>
            <div className="flex-1 text-center md:text-left space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
                Licença de Teste Gratuita • 30 Dias Grátis
              </span>
              <h2 className="font-display text-2xl sm:text-4xl uppercase tracking-wide text-white">
                Use de graça por 30 dias. Só pague se aprovar.
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl">
                Coloque o <strong className="text-white">{SAAS_INFO.name}</strong> para rodar na sua barbearia por 30 dias completos sem pagar nada e sem cadastrar cartão. Se você aprovar o sistema, basta ativar sua assinatura pelo próprio painel via Pix ou Cartão recorrente (Mercado Pago) — sem fidelidade, cancele quando quiser.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                href="/contratos?tipo=termos"
                className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/45 bg-emerald-500/15 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-emerald-300 hover:bg-emerald-500 hover:text-zinc-950 transition"
              >
                <FileText className="w-4 h-4" />
                Ver Termos de Uso
              </Link>
            </div>
          </div>
        </section>

        {/* Programa de Parceiros */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
          <div className="rounded-3xl border border-zinc-800 bg-zinc-950/90 p-7 sm:p-9 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-orange-400">
                <Handshake className="w-4 h-4" />
                Programa de Parceiros Navalhete
              </span>
              <h2 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-white">
                Indique barbearias e ganhe 100% do 1º mês pago
              </h2>
              <p className="text-sm text-zinc-400 max-w-xl">
                Conhece barbeiros ou donos de barbearia? Cadastre-se como parceiro, envie indicações e receba no Pix o valor integral do primeiro mês de cada venda fechada.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
              <Link
                href="/parceiros"
                className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition"
              >
                <Handshake className="w-4 h-4" />
                Quero Ser Parceiro
              </Link>
              <Link
                href="/contratos?tipo=parceiro"
                className="inline-flex items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-xs font-bold text-zinc-200 hover:border-orange-500/50 transition"
              >
                <FileText className="w-4 h-4 text-orange-400" />
                Termo do Parceiro
              </Link>
            </div>
          </div>
        </section>

        {/* CTA Final */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-8">
          <div className="rounded-3xl border border-orange-500/35 bg-gradient-to-r from-orange-500/15 via-zinc-950 to-zinc-950 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400">
                <Sparkles className="w-4 h-4" />
                Comece hoje mesmo
              </div>
              <h2 className="font-display text-2xl sm:text-3xl uppercase tracking-wide text-white">
                Pronto para profissionalizar sua barbearia de vez?
              </h2>
              <p className="text-sm text-zinc-400 max-w-xl">
                Experimente agora a <strong className="text-zinc-200">Barbearia Prime Club</strong> e veja como seus clientes vão amar agendar com você.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <Link
                href="/barbearia-prime"
                className="inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition"
              >
                Testar Barbearia Modelo
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`https://wa.me/55${SAAS_INFO.contactWhatsapp}?text=${encodeURIComponent(
                  `Olá! Vi no site do ${SAAS_INFO.name} e gostaria de saber mais sobre o sistema para minha barbearia.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 py-3.5 text-xs font-bold text-zinc-200 hover:border-orange-500/60 transition"
              >
                <BarChart3 className="w-4 h-4 text-orange-400" />
                Falar no WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
