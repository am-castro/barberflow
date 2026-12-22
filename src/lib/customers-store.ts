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
import { isValidBrazilianPhone, normalizePhone } from "@/lib/phone";

export interface CustomerRecord {
  phone: string;
  name: string;
  notes: string;
  birthDate?: string; // "YYYY-MM-DD"
  createdAt: string;
  updatedAt: string;
}

function localCustomersPath(slug: string) {
  return path.join(process.cwd(), `.local-tenant-${slug}-customers.json`);
}

async function readLocalCustomers(slug: string): Promise<CustomerRecord[]> {
  try {
    const raw = await fs.readFile(localCustomersPath(slug), "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocalCustomers(
  slug: string,
  items: CustomerRecord[]
): Promise<void> {
  await fs.writeFile(
    localCustomersPath(slug),
    JSON.stringify(items, null, 2),
    "utf-8"
  );
}

export async function listCustomers(slug: string): Promise<CustomerRecord[]> {
  let items: CustomerRecord[];
  const db = getFirestoreDb();
  if (db) {
    const snap = await getDocs(collection(db, "tenants", slug, "customers"));
    items = snap.docs.map((d) => d.data() as CustomerRecord);
  } else {
    items = await readLocalCustomers(slug);
  }

  return items.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function upsertCustomer(
  slug: string,
  input: {
    phone: string;
    name: string;
    notes?: string;
    birthDate?: string;
  }
): Promise<CustomerRecord> {
  const phone = normalizePhone(input.phone);
  if (!isValidBrazilianPhone(phone)) {
    throw new Error("Informe um número de telefone válido com DDD.");
  }

  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) {
    throw new Error("Informe o nome do cliente (mínimo 2 caracteres).");
  }

  const notes = (input.notes ?? "").trim().slice(0, 240);
  const cleanBirthDate =
    typeof input.birthDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(input.birthDate.trim())
      ? input.birthDate.trim()
      : input.birthDate === ""
        ? ""
        : undefined;
  const now = new Date().toISOString();

  const db = getFirestoreDb();
  if (db) {
    const ref = doc(db, "tenants", slug, "customers", phone);
    const existingSnap = await getDoc(ref);
    const existing = existingSnap.exists()
      ? (existingSnap.data() as CustomerRecord)
      : null;

    const finalBirthDate =
      cleanBirthDate !== undefined ? cleanBirthDate : existing?.birthDate ?? "";

    const record: CustomerRecord = {
      phone,
      name,
      notes,
      ...(finalBirthDate ? { birthDate: finalBirthDate } : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await setDoc(ref, record);
    return record;
  }

  const all = await readLocalCustomers(slug);
  const idx = all.findIndex((c) => c.phone === phone);
  const existingLocal = idx >= 0 ? all[idx] : null;
  const finalBirthDate =
    cleanBirthDate !== undefined
      ? cleanBirthDate
      : existingLocal?.birthDate ?? "";
  const record: CustomerRecord = {
    phone,
    name,
    notes,
    ...(finalBirthDate ? { birthDate: finalBirthDate } : {}),
    createdAt: existingLocal ? existingLocal.createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) all[idx] = record;
  else all.push(record);
  await writeLocalCustomers(slug, all);
  return record;
}

export async function deleteCustomer(
  slug: string,
  rawPhone: string
): Promise<void> {
  const phone = normalizePhone(rawPhone);
  if (!phone) throw new Error("Telefone inválido.");

  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, "tenants", slug, "customers", phone));
    return;
  }

  const all = await readLocalCustomers(slug);
  await writeLocalCustomers(
    slug,
    all.filter((c) => c.phone !== phone)
  );
}
