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

export type TicketStatus = "open" | "answered" | "closed";

export interface TicketMessage {
  id: string;
  senderRole: "tenant" | "master";
  senderName: string;
  senderEmail: string;
  text: string;
  imageBase64?: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  slug: string;
  barbershopName: string;
  openedByEmail: string;
  subject: string;
  status: TicketStatus;
  unreadByMaster: boolean;
  unreadByTenant: boolean;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

const COLLECTION_NAME = "support_tickets";
const LOCAL_PATH = path.join(process.cwd(), ".local-support-tickets.json");
const MAX_IMAGE_BASE64_LENGTH = 450_000; // ~330KB compressed JPEG

async function readLocal(): Promise<SupportTicketRecord[]> {
  try {
    const raw = await fs.readFile(LOCAL_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SupportTicketRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeLocal(items: SupportTicketRecord[]): Promise<void> {
  await fs.writeFile(LOCAL_PATH, JSON.stringify(items, null, 2), "utf-8");
}

function sanitizeImageBase64(raw?: string): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("data:image/")) return undefined;
  if (trimmed.length > MAX_IMAGE_BASE64_LENGTH) {
    throw new Error(
      "A imagem anexada é muito grande. Tente uma foto menor."
    );
  }
  return trimmed;
}

function cleanMessageForFirestore(msg: TicketMessage): TicketMessage {
  const out: TicketMessage = {
    id: msg.id,
    senderRole: msg.senderRole,
    senderName: msg.senderName,
    senderEmail: msg.senderEmail,
    text: msg.text,
    createdAt: msg.createdAt,
  };
  if (msg.imageBase64) {
    out.imageBase64 = msg.imageBase64;
  }
  return out;
}

export async function listAllTickets(): Promise<SupportTicketRecord[]> {
  const db = getFirestoreDb();
  let items: SupportTicketRecord[];
  if (db) {
    const snap = await getDocs(collection(db, COLLECTION_NAME));
    items = snap.docs.map((d) => d.data() as SupportTicketRecord);
  } else {
    items = await readLocal();
  }
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function listTicketsForTenant(
  slug: string
): Promise<SupportTicketRecord[]> {
  const all = await listAllTickets();
  return all.filter((t) => t.slug === slug);
}

export async function getTicketById(
  id: string
): Promise<SupportTicketRecord | null> {
  const db = getFirestoreDb();
  if (db) {
    const snap = await getDoc(doc(db, COLLECTION_NAME, id));
    return snap.exists() ? (snap.data() as SupportTicketRecord) : null;
  }
  const all = await readLocal();
  return all.find((t) => t.id === id) ?? null;
}

async function saveTicket(record: SupportTicketRecord): Promise<void> {
  const cleaned: SupportTicketRecord = {
    ...record,
    messages: record.messages.map(cleanMessageForFirestore),
  };
  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, COLLECTION_NAME, cleaned.id), cleaned);
    return;
  }
  const all = await readLocal();
  const idx = all.findIndex((t) => t.id === cleaned.id);
  if (idx >= 0) all[idx] = cleaned;
  else all.push(cleaned);
  await writeLocal(all);
}

export async function createTicket(input: {
  slug: string;
  barbershopName: string;
  openedByEmail: string;
  subject: string;
  text: string;
  imageBase64?: string;
}): Promise<SupportTicketRecord> {
  const subject = input.subject.trim().slice(0, 120);
  const text = input.text.trim().slice(0, 2000);
  const imageBase64 = sanitizeImageBase64(input.imageBase64);

  if (subject.length < 3) {
    throw new Error("Informe um assunto para o chamado (mín. 3 caracteres).");
  }
  if (!text && !imageBase64) {
    throw new Error("Escreva uma mensagem ou anexe uma imagem.");
  }

  const now = new Date().toISOString();
  const firstMessage: TicketMessage = cleanMessageForFirestore({
    id: crypto.randomUUID(),
    senderRole: "tenant",
    senderName: input.barbershopName || input.slug,
    senderEmail: input.openedByEmail,
    text,
    imageBase64,
    createdAt: now,
  });

  const record: SupportTicketRecord = {
    id: crypto.randomUUID(),
    slug: input.slug,
    barbershopName: input.barbershopName || input.slug,
    openedByEmail: input.openedByEmail,
    subject,
    status: "open",
    unreadByMaster: true,
    unreadByTenant: false,
    messages: [firstMessage],
    createdAt: now,
    updatedAt: now,
  };

  await saveTicket(record);
  return record;
}

export async function addTicketMessage(input: {
  ticketId: string;
  senderRole: "tenant" | "master";
  senderName: string;
  senderEmail: string;
  text: string;
  imageBase64?: string;
  tenantSlugCheck?: string;
}): Promise<SupportTicketRecord> {
  const ticket = await getTicketById(input.ticketId);
  if (!ticket) {
    throw new Error("Ticket não encontrado.");
  }
  if (input.tenantSlugCheck && ticket.slug !== input.tenantSlugCheck) {
    throw new Error("Sem permissão para responder a este ticket.");
  }

  const text = input.text.trim().slice(0, 2000);
  const imageBase64 = sanitizeImageBase64(input.imageBase64);
  if (!text && !imageBase64) {
    throw new Error("Escreva uma mensagem ou anexe uma imagem.");
  }

  const now = new Date().toISOString();
  const msg = cleanMessageForFirestore({
    id: crypto.randomUUID(),
    senderRole: input.senderRole,
    senderName: input.senderName,
    senderEmail: input.senderEmail,
    text,
    imageBase64,
    createdAt: now,
  });

  const updated: SupportTicketRecord = {
    ...ticket,
    status: input.senderRole === "master" ? "answered" : "open",
    unreadByMaster: input.senderRole === "tenant",
    unreadByTenant: input.senderRole === "master",
    messages: [...ticket.messages, msg],
    updatedAt: now,
  };

  await saveTicket(updated);
  return updated;
}

export async function updateTicketStatus(
  ticketId: string,
  status: TicketStatus,
  tenantSlugCheck?: string
): Promise<SupportTicketRecord> {
  const ticket = await getTicketById(ticketId);
  if (!ticket) throw new Error("Ticket não encontrado.");
  if (tenantSlugCheck && ticket.slug !== tenantSlugCheck) {
    throw new Error("Sem permissão.");
  }

  const updated: SupportTicketRecord = {
    ...ticket,
    status,
    unreadByMaster: status === "closed" ? false : ticket.unreadByMaster,
    updatedAt: new Date().toISOString(),
  };
  await saveTicket(updated);
  return updated;
}

export async function markTicketRead(
  ticketId: string,
  role: "tenant" | "master",
  tenantSlugCheck?: string
): Promise<SupportTicketRecord | null> {
  const ticket = await getTicketById(ticketId);
  if (!ticket) return null;
  if (tenantSlugCheck && ticket.slug !== tenantSlugCheck) return null;

  const updated: SupportTicketRecord = {
    ...ticket,
    unreadByMaster: role === "master" ? false : ticket.unreadByMaster,
    unreadByTenant: role === "tenant" ? false : ticket.unreadByTenant,
  };
  await saveTicket(updated);
  return updated;
}

export async function deleteTicket(ticketId: string): Promise<void> {
  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, COLLECTION_NAME, ticketId));
    return;
  }
  const all = await readLocal();
  await writeLocal(all.filter((t) => t.id !== ticketId));
}
