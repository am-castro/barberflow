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
import { getFirestoreDb } from "@/lib/firebase";

export type TenantPlan = "essencial" | "profissional" | "multi";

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
      "antoniomarcos.mc36@gmail.com",
      "amkingplayer@gmail.com",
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
