export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
  popular?: boolean;
}

export interface BarberProfile {
  id: string;
  name: string;
  role: string;
  bio: string;
  active: boolean;
}

export interface DaySchedule {
  dayOfWeek: number; // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
  label: string;
  shortLabel: string;
  open: string | null; // "HH:MM"
  close: string | null; // "HH:MM"
}

export interface PaymentMethodConfig {
  id: string;
  name: string;
  feePercent: number; // ex: 0, 0.37, 1.99, 3.99
}

export type BookingMode = "direct_confirm" | "whatsapp_manual";

export const BOOKING_MODE_OPTIONS: ReadonlyArray<{
  value: BookingMode;
  title: string;
  badge: string;
  description: string;
}> = [
  {
    value: "direct_confirm",
    title: "Agendamento Direto com Aprovação",
    badge: "Salva na Agenda",
    description:
      "O cliente escolhe o horário no site e o pedido entra direto na sua agenda como pendente para a barbearia aprovar ou recusar com 1 clique.",
  },
  {
    value: "whatsapp_manual",
    title: "Solicitação via WhatsApp (Agenda Manual)",
    badge: "Via WhatsApp",
    description:
      "O cliente escolhe o horário no site e envia a mensagem formatada no WhatsApp; a barbearia cola no painel para confirmar e bloquear o horário.",
  },
];

export const SAAS_INFO = {
  name: "Navalhete",
  tagline: "Agenda lotada, caixa no bolso e clientes voltando sempre — tudo no seu celular.",
  demoSlug: "barbearia-prime",
  timezone: "America/Fortaleza",
  utcOffset: "-03:00",
  contactWhatsapp: "85991462334",
};

export const DEVELOPER_INFO = {
  name: "Antonio Marcos Castro",
  role: "Desenvolvedor Full Stack",
  githubUrl: "https://github.com/am-castro",
  githubHandle: "@am-castro",
  linkedinUrl: "https://www.linkedin.com/in/antoniosoft/",
  linkedinLabel: "LinkedIn",
};

export const SAAS_PLANS = [
  {
    id: "essencial",
    name: "Essencial",
    priceLabel: "R$ 29",
    originalPriceLabel: "R$ 49",
    priceCents: 2900,
    period: "/mês",
    description: "Para quem quer sair do caderno e profissionalizar a agenda hoje.",
    highlight: false,
    features: [
      "30 dias grátis para testar sem compromisso",
      "Site exclusivo com sua marca, logo e fotos",
      "Link pronto na bio para agendar em 20 segundos",
      "Fim de horários duplicados ou furos na agenda",
      "Escolha entre aprovação direta ou via WhatsApp",
      "Acesso rápido direto na tela inicial do celular",
      "Controle completo de serviços, preços e horários",
    ],
  },
  {
    id: "profissional",
    name: "Profissional",
    priceLabel: "R$ 49",
    originalPriceLabel: "R$ 89",
    priceCents: 4900,
    period: "/mês",
    description: "O favorito das barbearias que querem faturar mais e fidelizar clientes.",
    highlight: true,
    badge: "Mais Escolhido",
    features: [
      "30 dias grátis para testar sem compromisso",
      "Tudo do plano Essencial + equipe de barbeiros",
      "Controle de caixa real: faturamento bruto, taxas e lucro limpo",
      "Cálculo automático das taxas da maquininha e Pix",
      "Ranking dos clientes mais fiéis para criar premiações",
      "Aviso de clientes sumidos com mensagem pronta para resgate",
      "Cópia de segurança automática dos seus dados todos os dias",
      "Acesso liberado para seus funcionários gerenciarem a agenda",
    ],
  },
  {
    id: "multi",
    name: "Rede / Multi-Unidades",
    priceLabel: "R$ 89",
    originalPriceLabel: "R$ 149",
    priceCents: 8900,
    period: "/mês",
    description: "Para quem tem mais de uma unidade ou equipe grande em expansão.",
    highlight: false,
    features: [
      "30 dias grátis para testar sem compromisso",
      "Tudo do plano Profissional",
      "Equipe ilimitada com acessos individuais",
      "Implantação assistida e suporte prioritário no WhatsApp",
      "Identidade visual completa com a cara da sua marca",
      "Relatórios gerenciais completos por qualquer período",
    ],
  },
] as const;

export function getSaasPlanById(planId: string) {
  return SAAS_PLANS.find((p) => p.id === planId) ?? SAAS_PLANS[1];
}

export const OPENING_HOURS: DaySchedule[] = [
  { dayOfWeek: 1, label: "Segunda-feira", shortLabel: "Seg", open: "09:00", close: "19:00" },
  { dayOfWeek: 2, label: "Terça-feira", shortLabel: "Ter", open: "09:00", close: "19:00" },
  { dayOfWeek: 3, label: "Quarta-feira", shortLabel: "Qua", open: "09:00", close: "19:00" },
  { dayOfWeek: 4, label: "Quinta-feira", shortLabel: "Qui", open: "09:00", close: "19:00" },
  { dayOfWeek: 5, label: "Sexta-feira", shortLabel: "Sex", open: "09:00", close: "20:00" },
  { dayOfWeek: 6, label: "Sábado", shortLabel: "Sáb", open: "09:00", close: "17:00" },
  { dayOfWeek: 0, label: "Domingo", shortLabel: "Dom", open: null, close: null },
];

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  { id: "dinheiro", name: "Dinheiro", feePercent: 0 },
  { id: "pix", name: "Pix", feePercent: 0.37 },
  { id: "debito", name: "Débito", feePercent: 1.99 },
  { id: "credito", name: "Crédito", feePercent: 3.99 },
];

export const GALLERY_CATEGORIES = [
  "Fade",
  "Barba",
  "Clássico",
  "Ambiente",
] as const;

export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export const SERVICES: ServiceItem[] = [
  {
    id: "corte-fade",
    name: "Corte Degradê / Fade",
    description: "Do social clássico ao degradê navalhado com finalização premium.",
    durationMinutes: 45,
    priceCents: 4500,
    popular: true,
  },
  {
    id: "combo-corte-barba",
    name: "Combo Corte + Barba",
    description: "Corte sob medida + barba na navalha com toalha quente e pós-barba.",
    durationMinutes: 60,
    priceCents: 7000,
    popular: true,
  },
  {
    id: "barba-navalha",
    name: "Barba na Navalha",
    description: "Modelagem, alinhamento preciso, hidratação e óleo essencial.",
    durationMinutes: 30,
    priceCents: 3500,
  },
  {
    id: "pezinho-sobrancelha",
    name: "Pezinho & Sobrancelha",
    description: "Acabamento nos contornos e design masculino na navalha.",
    durationMinutes: 20,
    priceCents: 2000,
  },
  {
    id: "pigmentacao",
    name: "Pigmentação de Barba/Cabelo",
    description: "Cobertura natural para realçar linhas, volume e definição.",
    durationMinutes: 30,
    priceCents: 3000,
  },
  {
    id: "corte-infantil",
    name: "Corte Infantil",
    description: "Atendimento paciente e estilo sob medida para os pequenos.",
    durationMinutes: 30,
    priceCents: 3500,
  },
];

export const BARBERS: BarberProfile[] = [
  {
    id: "lucas-mendes",
    name: "Lucas Mendes",
    role: "Master Barber",
    bio: "Especialista em Fade navalhado, corte social e visagismo.",
    active: true,
  },
  {
    id: "rafael-costa",
    name: "Rafael Costa",
    role: "Especialista em Barba",
    bio: "Referência em barboterapia, toalha quente e acabamento preciso.",
    active: true,
  },
  {
    id: "bruno-alves",
    name: "Bruno Alves",
    role: "Barbeiro Sênior",
    bio: "Cortes modernos, freestyle e pigmentação natural.",
    active: true,
  },
];

export const BARBERSHOP_INFO = {
  name: "Barbearia Prime Club",
  shortName: "PRIME",
  tagline: "Estilo clássico, precisão moderna e atendimento de alto padrão.",
  mission:
    "Somos especialistas em corte e barba, do clássico ao moderno (Fade). Nossa missão é oferecer uma experiência premium, pontualidade e cuidado sob medida para o seu estilo.",
  address: "Avenida Beira Mar, 1500, Meireles, Fortaleza - CE, 60165-121, Brasil",
  addressShort: "Av. Beira Mar, 1500 — Meireles, Fortaleza/CE",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Avenida+Beira+Mar,+1500,+Fortaleza+CE",
  timezone: "America/Fortaleza",
  utcOffset: "-03:00",
  slotIntervalMinutes: 30,
};

export function formatPriceBRL(priceCents: number): string {
  return (priceCents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function getActiveBarbers(): BarberProfile[] {
  return BARBERS.filter((b) => b.active);
}
