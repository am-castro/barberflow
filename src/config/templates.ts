import { formatPriceBRL, SAAS_INFO } from "@/config/barbershop";

export type LandingTemplateId =
  | "classic-dark"
  | "urban-street"
  | "royal-gold"
  | "minimal-studio";

export interface LandingTemplateItem {
  id: LandingTemplateId;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  priceCents: number; // 0 = gratuito / incluso
  previewAccent: string;
  previewBg: string;
  previewSecondary: string;
  highlights: string[];
}

export const DEFAULT_TEMPLATE_ID: LandingTemplateId = "classic-dark";

export const LANDING_TEMPLATES: LandingTemplateItem[] = [
  {
    id: "classic-dark",
    name: "Clássico Navalha",
    badge: "Incluso",
    tagline: "Visual escuro elegante com destaque laranja.",
    description:
      "O layout clássico de alta conversão do Navalhete, com hero lateral, status ao vivo e cartões escuros.",
    priceCents: 0,
    previewAccent: "#f97316",
    previewBg: "#0a0a0b",
    previewSecondary: "#18181b",
    highlights: ["Hero lateral clássica", "Cartões escuros com destaque laranja", "Incluso em todos os planos"],
  },
  {
    id: "urban-street",
    name: "Urban Street Neon",
    badge: "Mais Vendido",
    tagline: "Estilo street moderno com brilho ciano e energia urbana.",
    description:
      "Feito para barbearias jovens e modernas: banner impactante, faixa diagonal, acentos neon ciano + laranja e botões vibrantes.",
    priceCents: 4990,
    previewAccent: "#06b6d4",
    previewBg: "#090d16",
    previewSecondary: "#111827",
    highlights: ["Banner street full-width", "Acentos neon ciano & âmbar", "Visual jovem de alto impacto"],
  },
  {
    id: "royal-gold",
    name: "Royal Gentleman Gold",
    badge: "Premium VIP",
    tagline: "Luxo clássico com acabamento em ouro champanhe.",
    description:
      "Inspirado nas barbearias VIP mais exclusivas: hero centralizada imponente, molduras em ouro metálico (#d4af37) e visual de clube privado.",
    priceCents: 7990,
    previewAccent: "#d4af37",
    previewBg: "#0d0b08",
    previewSecondary: "#1c1710",
    highlights: ["Hero centralizada estilo VIP", "Molduras e detalhes em ouro", "Atmosfera de clube exclusivo"],
  },
  {
    id: "minimal-studio",
    name: "Minimal Studio Clean",
    badge: "Editorial",
    tagline: "Estúdio contemporâneo, limpo e focado nas fotos.",
    description:
      "Design editorial minimalista com layout assimétrico, contraste impecável e destaque absoluto para o portfólio de cortes e preços.",
    priceCents: 5990,
    previewAccent: "#e11d48",
    previewBg: "#111113",
    previewSecondary: "#1e1e22",
    highlights: ["Tipografia editorial limpa", "Foco total na galeria e preços", "Acento carmim sofisticado"],
  },
];

export function getTemplateById(id?: string): LandingTemplateItem {
  return (
    LANDING_TEMPLATES.find((t) => t.id === id) ?? LANDING_TEMPLATES[0]
  );
}

export function isValidTemplateId(id: string): id is LandingTemplateId {
  return LANDING_TEMPLATES.some((t) => t.id === id);
}

export interface TemplatePurchaseMessageInput {
  tenantSlug: string;
  tenantName: string;
  tenantAddress?: string;
  buyerEmail?: string;
  template: LandingTemplateItem;
}

export function buildTemplatePurchaseMessage(
  input: TemplatePurchaseMessageInput
): string {
  const priceText =
    input.template.priceCents > 0
      ? formatPriceBRL(input.template.priceCents)
      : "Gratuito";

  return [
    `*PEDIDO DE TEMPLATE — ${SAAS_INFO.name.toUpperCase()}* 🎨`,
    `Barbearia: ${input.tenantName}`,
    `Slug: ${input.tenantSlug}`,
    ...(input.tenantAddress ? [`Endereço: ${input.tenantAddress}`] : []),
    ...(input.buyerEmail ? [`Responsável: ${input.buyerEmail}`] : []),
    `Template ID: ${input.template.id}`,
    `Template: ${input.template.name}`,
    `Valor: ${priceText}`,
    "",
    "Olá! Quero liberar este template para minha barbearia. Pode me enviar a chave Pix?",
  ].join("\n");
}

export interface ParsedTemplatePurchase {
  ok: boolean;
  slug?: string;
  templateId?: LandingTemplateId;
  template?: LandingTemplateItem;
  tenantName?: string;
  buyerEmail?: string;
  priceText?: string;
  error?: string;
}

export function parseTemplatePurchaseMessage(
  rawText: string
): ParsedTemplatePurchase {
  const text = rawText.trim();
  if (!text) {
    return { ok: false, error: "Cole a mensagem recebida do cliente no WhatsApp." };
  }

  const pick = (label: string): string => {
    const regex = new RegExp(`^\\*?${label}\\*?\\s*:\\s*(.+)$`, "im");
    const match = text.match(regex);
    return match ? match[1].replace(/^\*+|\*+$/g, "").trim() : "";
  };

  const slug = pick("Slug").toLowerCase().replace(/^\/+/, "");
  const templateIdRaw = pick("Template ID").toLowerCase();
  const tenantName = pick("Barbearia");
  const buyerEmail = pick("Responsável");
  const priceText = pick("Valor");

  if (!slug) {
    return {
      ok: false,
      error:
        'Não encontrei o campo "Slug:" na mensagem. Peça ao cliente para enviar usando o botão Comprar do painel.',
    };
  }

  if (!templateIdRaw || !isValidTemplateId(templateIdRaw)) {
    return {
      ok: false,
      error: `Template ID "${templateIdRaw || "(vazio)"}" não reconhecido. IDs válidos: ${LANDING_TEMPLATES.map((t) => t.id).join(", ")}.`,
    };
  }

  const template = getTemplateById(templateIdRaw);
  return {
    ok: true,
    slug,
    templateId: template.id,
    template,
    tenantName: tenantName || slug,
    buyerEmail: buyerEmail || undefined,
    priceText: priceText || formatPriceBRL(template.priceCents),
  };
}
