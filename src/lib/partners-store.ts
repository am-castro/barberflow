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
import { getFirestoreDb } from "@/lib/firebase";

export interface PartnerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  pixKey: string;
  referralCode: string;
  active: boolean;
  contractAcceptedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type ReferralStatus = "pending" | "closed" | "paid" | "refunded";

export interface PartnerReferralRecord {
  id: string;
  partnerId: string;
  partnerName: string;
  referralCode: string;
  barbershopName: string;
  contactName: string;
  contactPhone: string;
  status: ReferralStatus;
  firstMonthValueCents: number;
  notes: string;
  closedAt?: string;
  paidAt?: string;
  refundedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartnersSnapshot {
  partners: PartnerRecord[];
  referrals: PartnerReferralRecord[];
}

const PARTNERS_COL = "partners";
const REFERRALS_COL = "partner_referrals";
const LOCAL_PARTNERS_PATH = path.join(process.cwd(), ".local-partners.json");
const LOCAL_REFERRALS_PATH = path.join(
  process.cwd(),
  ".local-partner-referrals.json"
);

function generateReferralCode(name: string): string {
  const base = name
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base || "PARC"}${suffix}`;
}

async function readLocal<T>(filePath: string): Promise<T[]> {
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function writeLocal<T>(filePath: string, items: T[]): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(items, null, 2), "utf-8");
}

export async function listPartners(): Promise<PartnerRecord[]> {
  const db = getFirestoreDb();
  let items: PartnerRecord[];
  if (db) {
    const snap = await getDocs(collection(db, PARTNERS_COL));
    items = snap.docs.map((d) => d.data() as PartnerRecord);
  } else {
    items = await readLocal<PartnerRecord>(LOCAL_PARTNERS_PATH);
  }
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listReferrals(): Promise<PartnerReferralRecord[]> {
  const db = getFirestoreDb();
  let items: PartnerReferralRecord[];
  if (db) {
    const snap = await getDocs(collection(db, REFERRALS_COL));
    items = snap.docs.map((d) => d.data() as PartnerReferralRecord);
  } else {
    items = await readLocal<PartnerReferralRecord>(LOCAL_REFERRALS_PATH);
  }
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPartnersSnapshot(): Promise<PartnersSnapshot> {
  const [partners, referrals] = await Promise.all([
    listPartners(),
    listReferrals(),
  ]);
  return { partners, referrals };
}

export async function upsertPartner(input: {
  id?: string;
  name: string;
  email: string;
  phone: string;
  pixKey: string;
  referralCode?: string;
  active?: boolean;
  contractAcceptedAt?: string;
}): Promise<PartnerRecord> {
  const name = input.name.trim().slice(0, 90);
  const email = input.email.trim().toLowerCase().slice(0, 120);
  const phone = input.phone.trim().slice(0, 30);
  const pixKey = input.pixKey.trim().slice(0, 120);

  if (name.length < 2) throw new Error("Informe o nome completo do parceiro.");
  if (!phone || phone.replace(/\D/g, "").length < 8) {
    throw new Error("Informe um WhatsApp válido do parceiro.");
  }
  if (!pixKey) {
    throw new Error("Informe a chave Pix para recebimento das comissões.");
  }

  const now = new Date().toISOString();
  const db = getFirestoreDb();
  const all = await listPartners();

  let existing: PartnerRecord | null = null;
  if (input.id?.trim()) {
    existing = all.find((p) => p.id === input.id?.trim()) ?? null;
  } else if (email) {
    existing = all.find((p) => p.email === email) ?? null;
  }

  const id = existing?.id ?? crypto.randomUUID();
  const referralCode =
    input.referralCode?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "") ||
    existing?.referralCode ||
    generateReferralCode(name);

  const record: PartnerRecord = {
    id,
    name,
    email,
    phone,
    pixKey,
    referralCode,
    active:
      input.active !== undefined ? Boolean(input.active) : existing?.active ?? true,
    contractAcceptedAt:
      input.contractAcceptedAt || existing?.contractAcceptedAt || now,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  if (db) {
    await setDoc(doc(db, PARTNERS_COL, id), record);
  } else {
    const idx = all.findIndex((p) => p.id === id);
    if (idx >= 0) all[idx] = record;
    else all.push(record);
    await writeLocal(LOCAL_PARTNERS_PATH, all);
  }

  return record;
}

export async function createReferral(input: {
  partnerId?: string;
  referralCode?: string;
  barbershopName: string;
  contactName: string;
  contactPhone: string;
  notes?: string;
}): Promise<PartnerReferralRecord> {
  const barbershopName = input.barbershopName.trim().slice(0, 100);
  const contactName = input.contactName.trim().slice(0, 80);
  const contactPhone = input.contactPhone.trim().slice(0, 30);

  if (barbershopName.length < 2) {
    throw new Error("Informe o nome da barbearia indicada.");
  }
  if (!contactPhone || contactPhone.replace(/\D/g, "").length < 8) {
    throw new Error("Informe o WhatsApp do responsável da barbearia.");
  }

  const partners = await listPartners();
  const code = (input.referralCode ?? "").trim().toUpperCase();
  const partner =
    partners.find((p) => p.id === input.partnerId) ??
    partners.find((p) => p.referralCode.toUpperCase() === code) ??
    null;

  if (!partner) {
    throw new Error(
      "Código de parceiro não encontrado. Cadastre-se primeiro como parceiro."
    );
  }

  const now = new Date().toISOString();
  const record: PartnerReferralRecord = {
    id: crypto.randomUUID(),
    partnerId: partner.id,
    partnerName: partner.name,
    referralCode: partner.referralCode,
    barbershopName,
    contactName: contactName || "Responsável",
    contactPhone,
    status: "pending",
    firstMonthValueCents: 0,
    notes: (input.notes ?? "").trim().slice(0, 400),
    createdAt: now,
    updatedAt: now,
  };

  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, REFERRALS_COL, record.id), record);
  } else {
    const all = await readLocal<PartnerReferralRecord>(LOCAL_REFERRALS_PATH);
    all.push(record);
    await writeLocal(LOCAL_REFERRALS_PATH, all);
  }

  return record;
}

export async function updateReferralStatus(input: {
  id: string;
  status: ReferralStatus;
  firstMonthValueCents?: number;
  notes?: string;
}): Promise<PartnerReferralRecord> {
  const db = getFirestoreDb();
  let existing: PartnerReferralRecord | null = null;
  if (db) {
    const snap = await getDoc(doc(db, REFERRALS_COL, input.id));
    if (snap.exists()) existing = snap.data() as PartnerReferralRecord;
  } else {
    const all = await readLocal<PartnerReferralRecord>(LOCAL_REFERRALS_PATH);
    existing = all.find((r) => r.id === input.id) ?? null;
  }

  if (!existing) throw new Error("Indicação não encontrada.");

  const now = new Date().toISOString();
  const nextValue =
    input.firstMonthValueCents !== undefined
      ? Math.max(0, Math.round(Number(input.firstMonthValueCents) || 0))
      : existing.firstMonthValueCents;

  const updated: PartnerReferralRecord = {
    ...existing,
    status: input.status,
    firstMonthValueCents: nextValue,
    notes:
      input.notes !== undefined
        ? input.notes.trim().slice(0, 400)
        : existing.notes,
    updatedAt: now,
  };

  if (input.status === "closed" && !updated.closedAt) {
    updated.closedAt = now;
  }
  if (input.status === "paid" && !updated.paidAt) {
    updated.paidAt = now;
  }
  if (input.status === "refunded" && !updated.refundedAt) {
    updated.refundedAt = now;
  }

  // Strip undefined properties before Firestore write
  const cleaned = Object.fromEntries(
    Object.entries(updated).filter(([, v]) => v !== undefined)
  ) as PartnerReferralRecord;

  if (db) {
    await setDoc(doc(db, REFERRALS_COL, cleaned.id), cleaned);
  } else {
    const all = await readLocal<PartnerReferralRecord>(LOCAL_REFERRALS_PATH);
    const idx = all.findIndex((r) => r.id === cleaned.id);
    if (idx >= 0) all[idx] = cleaned;
    else all.push(cleaned);
    await writeLocal(LOCAL_REFERRALS_PATH, all);
  }

  return cleaned;
}

export async function recordAutomaticPartnerSale(input: {
  referralCode: string;
  barbershopName: string;
  contactName: string;
  contactPhone: string;
  firstMonthValueCents: number;
  tenantSlug: string;
}): Promise<PartnerReferralRecord | null> {
  const code = input.referralCode.trim().toUpperCase();
  if (!code) return null;

  const partners = await listPartners();
  const partner = partners.find(
    (p) => p.active && p.referralCode.toUpperCase() === code
  );
  if (!partner) return null;

  const now = new Date().toISOString();
  const record: PartnerReferralRecord = {
    id: crypto.randomUUID(),
    partnerId: partner.id,
    partnerName: partner.name,
    referralCode: partner.referralCode,
    barbershopName: input.barbershopName.trim().slice(0, 100),
    contactName: (input.contactName || input.barbershopName).trim().slice(0, 90),
    contactPhone: (input.contactPhone || "Cadastrado no app").trim().slice(0, 30),
    status: "closed",
    firstMonthValueCents: Math.max(0, Math.round(input.firstMonthValueCents)),
    notes: `Venda automática via link ?partner=${partner.referralCode} (barbearia /${input.tenantSlug})`,
    closedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, REFERRALS_COL, record.id), record);
  } else {
    const all = await readLocal<PartnerReferralRecord>(LOCAL_REFERRALS_PATH);
    all.push(record);
    await writeLocal(LOCAL_REFERRALS_PATH, all);
  }

  return record;
}

export async function deletePartner(id: string): Promise<void> {
  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, PARTNERS_COL, id));
    return;
  }
  const all = await readLocal<PartnerRecord>(LOCAL_PARTNERS_PATH);
  await writeLocal(
    LOCAL_PARTNERS_PATH,
    all.filter((p) => p.id !== id)
  );
}

export async function deleteReferral(id: string): Promise<void> {
  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, REFERRALS_COL, id));
    return;
  }
  const all = await readLocal<PartnerReferralRecord>(LOCAL_REFERRALS_PATH);
  await writeLocal(
    LOCAL_REFERRALS_PATH,
    all.filter((r) => r.id !== id)
  );
}
