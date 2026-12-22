import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import {
  BARBERSHOP_INFO,
  SAAS_INFO,
} from "@/config/barbershop";
import {
  DEFAULT_TEMPLATE_ID,
  getTemplateById,
  isValidTemplateId,
  type LandingTemplateId,
} from "@/config/templates";
import { getFirestoreDb } from "@/lib/firebase";
import { recordAutomaticPartnerSale } from "@/lib/partners-store";

export type TenantPlan = "essencial" | "profissional" | "multi";

export interface TenantPaymentRecord {
  id: string;
  monthRef: string; // "YYYY-MM"
  amountCents: number;
  paidAt: string; // ISO
  method: string;
  notes?: string;
  mpPaymentId?: string;
}

export interface TenantRecord {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  mission: string;
  address: string;
  addressShort: string;
  mapsUrl: string;
  logoUrl: string;
  customDomain?: string;
  accentColor: string;
  plan: TenantPlan;
  active: boolean;
  adminEmails: string[];
  ownerName?: string;
  documentId?: string; // CPF ou CNPJ
  billingDay?: number; // 1..28
  trialEndsAt?: string; // "YYYY-MM-DD" (30 dias grátis a partir da criação)
  nextDueDate?: string; // "YYYY-MM-DD"
  paymentHistory?: TenantPaymentRecord[];
  mpPreapprovalId?: string;
  mpPreapprovalStatus?: string;
  mpLastPaymentId?: string;
  mpPayerEmail?: string;
  refundRequestedAt?: string;
  refundStatus?: "none" | "requested" | "refunded";
  inviteCode?: string;
  referredByPartnerCode?: string;
  referredByTenantSlug?: string;
  referralRewardGranted?: boolean;
  referralRewardsCount?: number;
  activeTemplateId?: LandingTemplateId;
  ownedTemplateIds?: LandingTemplateId[];
  createdAt: string;
  updatedAt: string;
}

const TENANTS_COLLECTION = "tenants";
const LOCAL_TENANTS_PATH = path.join(process.cwd(), ".local-tenants.json");

const RESERVED_SLUGS = new Set([
  "admin",
  "master",
  "api",
  "agendar",
  "login",
  "robots.txt",
  "sitemap.xml",
  "manifest.webmanifest",
  "favicon.ico",
  "_next",
]);

export function sanitizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function isValidTenantSlug(slug: string): boolean {
  return (
    /^[a-z0-9][a-z0-9-_]{2,39}$/.test(slug) && !RESERVED_SLUGS.has(slug)
  );
}

async function readLocalTenants(): Promise<TenantRecord[]> {
  try {
    const raw = await fs.readFile(LOCAL_TENANTS_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocalTenants(items: TenantRecord[]): Promise<void> {
  await fs.writeFile(LOCAL_TENANTS_PATH, JSON.stringify(items, null, 2), "utf-8");
}

function buildMapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

function sanitizeEmails(emails: unknown): string[] {
  if (!Array.isArray(emails)) return [];
  return Array.from(
    new Set(
      emails
        .map((e) => String(e ?? "").trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  ).sort();
}

export function buildDemoTenantRecord(): TenantRecord {
  const now = new Date().toISOString();
  return {
    slug: SAAS_INFO.demoSlug,
    name: BARBERSHOP_INFO.name,
    shortName: BARBERSHOP_INFO.shortName,
    tagline: BARBERSHOP_INFO.tagline,
    mission: BARBERSHOP_INFO.mission,
    address: BARBERSHOP_INFO.address,
    addressShort: BARBERSHOP_INFO.addressShort,
    mapsUrl: BARBERSHOP_INFO.mapsUrl,
    logoUrl: "/logo-prime-club.jpg",
    accentColor: "#F97316",
    plan: "profissional",
    active: true,
    adminEmails: [
      "gerente@barbeariaprime.demo",
      "barbeiro@barbeariaprime.demo",
    ],
    createdAt: now,
    updatedAt: now,
  };
}

export async function listTenants(): Promise<TenantRecord[]> {
  const db = getFirestoreDb();
  let items: TenantRecord[];
  if (db) {
    const snap = await getDocs(collection(db, TENANTS_COLLECTION));
    items = snap.docs.map((d) => d.data() as TenantRecord);
  } else {
    items = await readLocalTenants();
  }
  return items.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function getTenant(slug: string): Promise<TenantRecord | null> {
  const clean = sanitizeSlug(slug);
  if (!clean) return null;

  const db = getFirestoreDb();
  if (db) {
    const snap = await getDoc(doc(db, TENANTS_COLLECTION, clean));
    return snap.exists() ? (snap.data() as TenantRecord) : null;
  }

  const all = await readLocalTenants();
  return all.find((t) => t.slug === clean) ?? null;
}

export function normalizeDomain(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
  if (!cleaned) return "";
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(cleaned)) {
    throw new Error(
      "Domínio inválido. Informe apenas o domínio, ex: suabarbearia.com.br"
    );
  }
  return cleaned;
}

export async function getTenantByDomain(
  rawHost: string
): Promise<TenantRecord | null> {
  const host = rawHost
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
  if (!host) return null;
  const bare = host.replace(/^www\./, "");
  const all = await listTenants();
  return (
    all.find((t) => {
      if (!t.active || !t.customDomain) return false;
      const d = t.customDomain.toLowerCase().replace(/^www\./, "");
      return t.customDomain.toLowerCase() === host || d === bare;
    }) ?? null
  );
}

export async function getTenantByInviteCode(
  rawCode: string
): Promise<TenantRecord | null> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return null;
  const all = await listTenants();
  return (
    all.find((t) => (t.inviteCode ?? "").toUpperCase() === code) ?? null
  );
}

function generateTenantInviteCode(slug: string): string {
  const prefix = slug
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 4);
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `NV-${prefix || "SHOP"}${rand}`;
}

export interface UpsertTenantInput {
  slug: string;
  name: string;
  shortName?: string;
  tagline?: string;
  mission?: string;
  address?: string;
  addressShort?: string;
  mapsUrl?: string;
  logoUrl?: string;
  customDomain?: string;
  accentColor?: string;
  plan?: TenantPlan;
  active?: boolean;
  adminEmails?: string[];
  ownerName?: string;
  documentId?: string;
  billingDay?: number;
  trialEndsAt?: string;
  nextDueDate?: string;
  paymentHistory?: TenantPaymentRecord[];
  mpPreapprovalId?: string;
  mpPreapprovalStatus?: string;
  mpLastPaymentId?: string;
  mpPayerEmail?: string;
  refundRequestedAt?: string;
  refundStatus?: "none" | "requested" | "refunded";
  inviteCode?: string;
  referredByPartnerCode?: string;
  referredByTenantSlug?: string;
  referralRewardGranted?: boolean;
  referralRewardsCount?: number;
  activeTemplateId?: LandingTemplateId;
  ownedTemplateIds?: LandingTemplateId[];
}

export async function upsertTenant(
  input: UpsertTenantInput
): Promise<TenantRecord> {
  const slug = sanitizeSlug(input.slug);
  if (!isValidTenantSlug(slug)) {
    throw new Error(
      "URL (slug) inválida. Use 3 a 40 letras minúsculas, números ou hífen (ex: barbearia-prime)."
    );
  }

  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) {
    throw new Error("Informe o nome da barbearia.");
  }

  const existing = await getTenant(slug);
  const now = new Date().toISOString();
  const address = (input.address ?? existing?.address ?? "").trim().slice(0, 200);
  const addressShort =
    (input.addressShort ?? existing?.addressShort ?? address).trim().slice(0, 120);
  const mapsUrl =
    (input.mapsUrl ?? "").trim() ||
    (address ? buildMapsUrl(address) : existing?.mapsUrl ?? "");

  const plan: TenantPlan =
    input.plan === "essencial" ||
    input.plan === "profissional" ||
    input.plan === "multi"
      ? input.plan
      : existing?.plan ?? "profissional";

  const nextCustomDomain =
    input.customDomain !== undefined
      ? normalizeDomain(input.customDomain)
      : existing?.customDomain ?? "";

  const rawBillingDay = Number(input.billingDay ?? existing?.billingDay ?? 10);
  const billingDay =
    Number.isFinite(rawBillingDay) && rawBillingDay >= 1 && rawBillingDay <= 28
      ? Math.round(rawBillingDay)
      : 10;

  const trialEndsAt =
    typeof input.trialEndsAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.trialEndsAt)
      ? input.trialEndsAt
      : existing?.trialEndsAt ?? computeDefaultTrialEndDate(existing?.createdAt ?? now);

  const nextDueDate =
    typeof input.nextDueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.nextDueDate)
      ? input.nextDueDate
      : existing?.nextDueDate ?? trialEndsAt;

  const ownedRaw = Array.isArray(input.ownedTemplateIds)
    ? input.ownedTemplateIds
    : existing?.ownedTemplateIds ?? [DEFAULT_TEMPLATE_ID];
  const ownedTemplateIds: LandingTemplateId[] = Array.from(
    new Set([
      DEFAULT_TEMPLATE_ID,
      ...ownedRaw.filter((id): id is LandingTemplateId => isValidTemplateId(String(id))),
    ])
  );

  const candidateActiveTpl = input.activeTemplateId ?? existing?.activeTemplateId ?? DEFAULT_TEMPLATE_ID;
  const activeTemplateId: LandingTemplateId =
    isValidTemplateId(String(candidateActiveTpl)) &&
    ownedTemplateIds.includes(candidateActiveTpl)
      ? candidateActiveTpl
      : DEFAULT_TEMPLATE_ID;

  const paymentHistory: TenantPaymentRecord[] = Array.isArray(input.paymentHistory)
    ? input.paymentHistory
    : existing?.paymentHistory ?? [];

  const record: TenantRecord = {
    slug,
    name,
    shortName:
      (input.shortName ?? existing?.shortName ?? name.split(" ")[0] ?? "BARBER")
        .trim()
        .slice(0, 24)
        .toUpperCase(),
    tagline: (
      input.tagline ??
      existing?.tagline ??
      "Estilo, precisão e atendimento premium."
    )
      .trim()
      .slice(0, 160),
    mission: (
      input.mission ??
      existing?.mission ??
      "Especialistas em corte e barba, do clássico ao moderno (Fade), oferecendo uma experiência exclusiva."
    )
      .trim()
      .slice(0, 400),
    address,
    addressShort,
    mapsUrl,
    logoUrl: (input.logoUrl ?? existing?.logoUrl ?? "").trim(),
    ...(nextCustomDomain ? { customDomain: nextCustomDomain } : {}),
    accentColor:
      typeof input.accentColor === "string" &&
      /^#[0-9A-Fa-f]{6}$/.test(input.accentColor)
        ? input.accentColor
        : existing?.accentColor ?? "#F97316",
    plan,
    active: input.active !== undefined ? Boolean(input.active) : existing?.active ?? true,
    adminEmails:
      input.adminEmails !== undefined
        ? sanitizeEmails(input.adminEmails)
        : existing?.adminEmails ?? [],
    ...(input.ownerName !== undefined
      ? input.ownerName.trim()
        ? { ownerName: input.ownerName.trim().slice(0, 100) }
        : {}
      : existing?.ownerName
        ? { ownerName: existing.ownerName }
        : {}),
    ...(input.documentId !== undefined
      ? input.documentId.trim()
        ? { documentId: input.documentId.trim().slice(0, 32) }
        : {}
      : existing?.documentId
        ? { documentId: existing.documentId }
        : {}),
    billingDay,
    trialEndsAt,
    nextDueDate,
    paymentHistory,
    ...(input.mpPreapprovalId !== undefined
      ? input.mpPreapprovalId
        ? { mpPreapprovalId: input.mpPreapprovalId }
        : {}
      : existing?.mpPreapprovalId
        ? { mpPreapprovalId: existing.mpPreapprovalId }
        : {}),
    ...(input.mpPreapprovalStatus !== undefined
      ? input.mpPreapprovalStatus
        ? { mpPreapprovalStatus: input.mpPreapprovalStatus }
        : {}
      : existing?.mpPreapprovalStatus
        ? { mpPreapprovalStatus: existing.mpPreapprovalStatus }
        : {}),
    ...(input.mpLastPaymentId !== undefined
      ? input.mpLastPaymentId
        ? { mpLastPaymentId: input.mpLastPaymentId }
        : {}
      : existing?.mpLastPaymentId
        ? { mpLastPaymentId: existing.mpLastPaymentId }
        : {}),
    ...(input.mpPayerEmail !== undefined
      ? input.mpPayerEmail
        ? { mpPayerEmail: input.mpPayerEmail }
        : {}
      : existing?.mpPayerEmail
        ? { mpPayerEmail: existing.mpPayerEmail }
        : {}),
    ...(input.refundRequestedAt !== undefined
      ? input.refundRequestedAt
        ? { refundRequestedAt: input.refundRequestedAt }
        : {}
      : existing?.refundRequestedAt
        ? { refundRequestedAt: existing.refundRequestedAt }
        : {}),
    ...(input.refundStatus !== undefined
      ? { refundStatus: input.refundStatus }
      : existing?.refundStatus
        ? { refundStatus: existing.refundStatus }
        : {}),
    inviteCode:
      (input.inviteCode ?? existing?.inviteCode ?? "").trim().toUpperCase() ||
      generateTenantInviteCode(slug),
    ...(input.referredByPartnerCode !== undefined
      ? input.referredByPartnerCode.trim()
        ? {
            referredByPartnerCode: input.referredByPartnerCode
              .trim()
              .toUpperCase(),
          }
        : {}
      : existing?.referredByPartnerCode
        ? { referredByPartnerCode: existing.referredByPartnerCode }
        : {}),
    ...(input.referredByTenantSlug !== undefined
      ? input.referredByTenantSlug.trim()
        ? { referredByTenantSlug: input.referredByTenantSlug.trim() }
        : {}
      : existing?.referredByTenantSlug
        ? { referredByTenantSlug: existing.referredByTenantSlug }
        : {}),
    ...(input.referralRewardGranted !== undefined
      ? { referralRewardGranted: Boolean(input.referralRewardGranted) }
      : existing?.referralRewardGranted !== undefined
        ? { referralRewardGranted: existing.referralRewardGranted }
        : {}),
    ...(input.referralRewardsCount !== undefined
      ? {
          referralRewardsCount: Math.max(
            0,
            Math.round(input.referralRewardsCount)
          ),
        }
      : existing?.referralRewardsCount !== undefined
        ? { referralRewardsCount: existing.referralRewardsCount }
        : {}),
    activeTemplateId,
    ownedTemplateIds,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, TENANTS_COLLECTION, slug), record);
  } else {
    const all = await readLocalTenants();
    const idx = all.findIndex((t) => t.slug === slug);
    if (idx >= 0) all[idx] = record;
    else all.push(record);
    await writeLocalTenants(all);
  }

  return record;
}

export async function updateTenantAdminEmails(
  slug: string,
  emails: string[]
): Promise<TenantRecord> {
  const existing = await getTenant(slug);
  if (!existing) throw new Error("Barbearia não encontrada.");
  return upsertTenant({
    ...existing,
    adminEmails: sanitizeEmails(emails),
  });
}

export async function deleteTenant(slug: string): Promise<void> {
  const clean = sanitizeSlug(slug);
  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, TENANTS_COLLECTION, clean));
    return;
  }
  const all = await readLocalTenants();
  await writeLocalTenants(all.filter((t) => t.slug !== clean));
}

function computeDefaultTrialEndDate(createdIso: string): string {
  const base = new Date(createdIso);
  if (Number.isNaN(base.getTime())) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 30);
    return d.toISOString().slice(0, 10);
  }
  base.setUTCDate(base.getUTCDate() + 30);
  return base.toISOString().slice(0, 10);
}

function computeDefaultNextDueDate(billingDay: number): string {
  const now = new Date();
  let y = now.getUTCFullYear();
  let m = now.getUTCMonth() + 1; // 1..12
  const d = Math.min(28, Math.max(1, billingDay));
  // Próximo mês no dia do vencimento
  m += 1;
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function addOneMonthIso(isoDate: string, billingDay: number): string {
  const [yRaw, mRaw] = isoDate.split("-").map(Number);
  if (!yRaw || !mRaw) return computeDefaultNextDueDate(billingDay);
  let y = yRaw;
  let m = mRaw + 1;
  if (m > 12) {
    m = 1;
    y += 1;
  }
  const d = Math.min(28, Math.max(1, billingDay));
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export async function recordTenantPayment(
  slug: string,
  input: {
    monthRef: string;
    amountCents: number;
    method: string;
    notes?: string;
    mpPaymentId?: string;
    advanceNextDueDate?: boolean;
    reactivateTenant?: boolean;
  }
): Promise<TenantRecord> {
  const existing = await getTenant(slug);
  if (!existing) throw new Error("Barbearia não encontrada.");

  // Evita duplicidade em webhooks repetidos do Mercado Pago
  if (
    input.mpPaymentId &&
    (existing.paymentHistory ?? []).some((p) => p.mpPaymentId === input.mpPaymentId)
  ) {
    return existing;
  }

  const now = new Date();
  const defaultMonthRef = `${now.getUTCFullYear()}-${String(
    now.getUTCMonth() + 1
  ).padStart(2, "0")}`;
  const monthRef = /^\d{4}-\d{2}$/.test(input.monthRef)
    ? input.monthRef
    : defaultMonthRef;

  const amountCents =
    Number.isFinite(input.amountCents) && input.amountCents >= 0
      ? Math.round(input.amountCents)
      : 0;

  const entry: TenantPaymentRecord = {
    id: crypto.randomUUID(),
    monthRef,
    amountCents,
    paidAt: now.toISOString(),
    method: (input.method || "Pix").trim().slice(0, 40),
    ...(input.notes?.trim() ? { notes: input.notes.trim().slice(0, 200) } : {}),
    ...(input.mpPaymentId ? { mpPaymentId: input.mpPaymentId } : {}),
  };

  const nextHistory = [entry, ...(existing.paymentHistory ?? [])];
  const billingDay = existing.billingDay ?? 10;
  let nextDueDate = existing.nextDueDate ?? computeDefaultNextDueDate(billingDay);

  if (input.advanceNextDueDate !== false) {
    const todayIso = now.toISOString().slice(0, 10);
    // Soma +30 dias diretamente sobre o saldo restante (inclui os 30 dias do teste grátis!)
    const baseIso = nextDueDate >= todayIso ? nextDueDate : todayIso;
    const baseDate = new Date(`${baseIso}T12:00:00Z`);
    if (!Number.isNaN(baseDate.getTime())) {
      baseDate.setUTCDate(baseDate.getUTCDate() + 30);
      nextDueDate = baseDate.toISOString().slice(0, 10);
    } else {
      const plus30 = new Date(now);
      plus30.setUTCDate(plus30.getUTCDate() + 30);
      nextDueDate = plus30.toISOString().slice(0, 10);
    }
  }

  // Verifica se é o 1º pagamento válido para disparar comissão do parceiro ou mês grátis da barbearia indicadora
  const hadPaidBefore = (existing.paymentHistory ?? []).some(
    (p) => p.amountCents > 0
  );
  let rewardGrantedNow = Boolean(existing.referralRewardGranted);

  if (amountCents > 0 && !hadPaidBefore && !rewardGrantedNow) {
    if (existing.referredByPartnerCode) {
      await recordAutomaticPartnerSale({
        referralCode: existing.referredByPartnerCode,
        barbershopName: existing.name,
        contactName: existing.ownerName || existing.name,
        contactPhone: existing.adminEmails[0] || "",
        firstMonthValueCents: amountCents,
        tenantSlug: existing.slug,
      }).catch(() => {});
      rewardGrantedNow = true;
    } else if (
      existing.referredByTenantSlug &&
      existing.referredByTenantSlug !== existing.slug
    ) {
      const referrer = await getTenant(existing.referredByTenantSlug);
      if (referrer) {
        const todayIso = now.toISOString().slice(0, 10);
        const refBase =
          referrer.nextDueDate && referrer.nextDueDate >= todayIso
            ? referrer.nextDueDate
            : todayIso;
        const refDate = new Date(`${refBase}T12:00:00Z`);
        refDate.setUTCDate(refDate.getUTCDate() + 30);
        const newRefDue = refDate.toISOString().slice(0, 10);

        const bonusEntry: TenantPaymentRecord = {
          id: crypto.randomUUID(),
          monthRef,
          amountCents: 0,
          paidAt: now.toISOString(),
          method: "Bônus Indicação (+30 dias grátis)",
          notes: `Mensalidade grátis pela indicação paga de ${existing.name}`,
        };

        await upsertTenant({
          ...referrer,
          active: true,
          nextDueDate: newRefDue,
          paymentHistory: [bonusEntry, ...(referrer.paymentHistory ?? [])],
          referralRewardsCount: (referrer.referralRewardsCount ?? 0) + 1,
        }).catch(() => {});
        rewardGrantedNow = true;
      }
    }
  }

  return upsertTenant({
    ...existing,
    active: input.reactivateTenant !== false ? true : existing.active,
    paymentHistory: nextHistory,
    nextDueDate,
    ...(rewardGrantedNow ? { referralRewardGranted: true } : {}),
    ...(input.mpPaymentId ? { mpLastPaymentId: input.mpPaymentId } : {}),
  });
}

export async function grantTenantTemplate(
  slug: string,
  templateId: string,
  activateNow = false
): Promise<TenantRecord> {
  const existing = await getTenant(slug);
  if (!existing) throw new Error("Barbearia não encontrada.");
  if (!isValidTemplateId(templateId)) {
    throw new Error(`Template "${templateId}" inválido.`);
  }

  const owned = Array.from(
    new Set<LandingTemplateId>([
      DEFAULT_TEMPLATE_ID,
      ...(existing.ownedTemplateIds ?? []),
      templateId,
    ])
  );

  return upsertTenant({
    ...existing,
    ownedTemplateIds: owned,
    ...(activateNow ? { activeTemplateId: templateId } : {}),
  });
}

export async function setTenantActiveTemplate(
  slug: string,
  templateId: string
): Promise<TenantRecord> {
  const existing = await getTenant(slug);
  if (!existing) throw new Error("Barbearia não encontrada.");
  if (!isValidTemplateId(templateId)) {
    throw new Error("Template inválido.");
  }

  const tpl = getTemplateById(templateId);
  const owned = new Set<LandingTemplateId>([
    DEFAULT_TEMPLATE_ID,
    ...(existing.ownedTemplateIds ?? []),
  ]);

  if (tpl.priceCents > 0 && !owned.has(templateId)) {
    throw new Error(
      `O template "${tpl.name}" ainda não está liberado para esta barbearia.`
    );
  }

  return upsertTenant({
    ...existing,
    activeTemplateId: templateId,
    ownedTemplateIds: Array.from(owned),
  });
}
