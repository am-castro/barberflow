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
import { getFortalezaNow } from "@/lib/schedule";

export interface ProductRecord {
  id: string;
  name: string;
  category: string;
  costCents: number;
  saleCents: number;
  stockQty: number;
  minStock: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProductItem {
  id: string;
  name: string;
  category: string;
  saleCents: number;
  stockQty: number;
}

export interface ProductSaleRecord {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCostCents: number;
  unitSaleCents: number;
  totalCostCents: number;
  totalSaleCents: number;
  feePercent: number;
  feeCents: number;
  netSaleCents: number;
  netProfitCents: number;
  paymentMethodName?: string;
  barberName?: string;
  customerName?: string;
  appointmentId?: string;
  date: string; // "YYYY-MM-DD"
  createdAt: string;
}

export type ExpenseCategory =
  | "Equipamento"
  | "Mantimento"
  | "Fixo"
  | "Manutenção"
  | "Outro";

export type ExpenseRecurrence = "none" | "monthly" | "yearly";

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amountCents: number;
  date: string; // "YYYY-MM-DD"
  notes?: string;
  recurrence?: ExpenseRecurrence;
  recurrenceDay?: number;
  recurrenceMonth?: number;
  lastPaidDate?: string;
  createdAt: string;
}

export interface InventorySnapshot {
  products: ProductRecord[];
  sales: ProductSaleRecord[];
  expenses: ExpenseRecord[];
}

function localPath(slug: string, kind: "products" | "sales" | "expenses") {
  return path.join(process.cwd(), `.local-tenant-${slug}-${kind}.json`);
}

async function readLocal<T>(
  slug: string,
  kind: "products" | "sales" | "expenses"
): Promise<T[]> {
  try {
    const raw = await fs.readFile(localPath(slug, kind), "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function writeLocal<T>(
  slug: string,
  kind: "products" | "sales" | "expenses",
  items: T[]
): Promise<void> {
  await fs.writeFile(
    localPath(slug, kind),
    JSON.stringify(items, null, 2),
    "utf-8"
  );
}

export async function listProducts(slug: string): Promise<ProductRecord[]> {
  const db = getFirestoreDb();
  let items: ProductRecord[];
  if (db) {
    const snap = await getDocs(collection(db, "tenants", slug, "products"));
    items = snap.docs.map((d) => d.data() as ProductRecord);
  } else {
    items = await readLocal<ProductRecord>(slug, "products");
  }
  return items.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function listPublicActiveProducts(
  slug: string
): Promise<PublicProductItem[]> {
  const all = await listProducts(slug);
  return all
    .filter((p) => p.active !== false && p.stockQty > 0)
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      saleCents: p.saleCents,
      stockQty: p.stockQty,
    }));
}

export async function toggleProductActive(
  slug: string,
  productId: string,
  active: boolean
): Promise<ProductRecord> {
  const products = await listProducts(slug);
  const existing = products.find((p) => p.id === productId);
  if (!existing) throw new Error("Produto não encontrado.");
  return upsertProduct(slug, { ...existing, active });
}

export async function listProductSales(
  slug: string
): Promise<ProductSaleRecord[]> {
  const db = getFirestoreDb();
  let items: ProductSaleRecord[];
  if (db) {
    const snap = await getDocs(
      collection(db, "tenants", slug, "product_sales")
    );
    items = snap.docs.map((d) => d.data() as ProductSaleRecord);
  } else {
    items = await readLocal<ProductSaleRecord>(slug, "sales");
  }
  return items.sort((a, b) =>
    `${b.date}T${b.createdAt}`.localeCompare(`${a.date}T${a.createdAt}`)
  );
}

export async function listExpenses(slug: string): Promise<ExpenseRecord[]> {
  const db = getFirestoreDb();
  let items: ExpenseRecord[];
  if (db) {
    const snap = await getDocs(collection(db, "tenants", slug, "expenses"));
    items = snap.docs.map((d) => d.data() as ExpenseRecord);
  } else {
    items = await readLocal<ExpenseRecord>(slug, "expenses");
  }
  return items.sort((a, b) =>
    `${b.date}T${b.createdAt}`.localeCompare(`${a.date}T${a.createdAt}`)
  );
}

export async function getInventorySnapshot(
  slug: string
): Promise<InventorySnapshot> {
  const [products, sales, expenses] = await Promise.all([
    listProducts(slug),
    listProductSales(slug),
    listExpenses(slug),
  ]);
  return { products, sales, expenses };
}

export async function upsertProduct(
  slug: string,
  input: {
    id?: string;
    name: string;
    category?: string;
    costCents: number;
    saleCents: number;
    stockQty: number;
    minStock?: number;
    active?: boolean;
  }
): Promise<ProductRecord> {
  const name = input.name.trim().slice(0, 80);
  if (name.length < 2) throw new Error("Informe o nome do produto.");

  const costCents = Math.max(0, Math.round(Number(input.costCents) || 0));
  const saleCents = Math.max(0, Math.round(Number(input.saleCents) || 0));
  const stockQty = Math.max(0, Math.round(Number(input.stockQty) || 0));
  const minStock = Math.max(0, Math.round(Number(input.minStock ?? 3) || 0));
  const category = (input.category || "Pomada").trim().slice(0, 40);

  const now = new Date().toISOString();
  const id = input.id?.trim() || crypto.randomUUID();
  const db = getFirestoreDb();

  let existing: ProductRecord | null = null;
  if (db) {
    const snap = await getDoc(doc(db, "tenants", slug, "products", id));
    if (snap.exists()) existing = snap.data() as ProductRecord;
  } else {
    const all = await readLocal<ProductRecord>(slug, "products");
    existing = all.find((p) => p.id === id) ?? null;
  }

  const record: ProductRecord = {
    id,
    name,
    category,
    costCents,
    saleCents,
    stockQty,
    minStock,
    active: input.active !== undefined ? Boolean(input.active) : true,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  if (db) {
    await setDoc(doc(db, "tenants", slug, "products", id), record);
  } else {
    const all = await readLocal<ProductRecord>(slug, "products");
    const idx = all.findIndex((p) => p.id === id);
    if (idx >= 0) all[idx] = record;
    else all.push(record);
    await writeLocal(slug, "products", all);
  }

  return record;
}

export async function adjustProductStock(
  slug: string,
  productId: string,
  delta: number
): Promise<ProductRecord> {
  const products = await listProducts(slug);
  const existing = products.find((p) => p.id === productId);
  if (!existing) throw new Error("Produto não encontrado.");
  const nextQty = Math.max(0, existing.stockQty + Math.round(delta));
  return upsertProduct(slug, { ...existing, stockQty: nextQty });
}

export async function deleteProduct(slug: string, id: string): Promise<void> {
  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, "tenants", slug, "products", id));
    return;
  }
  const all = await readLocal<ProductRecord>(slug, "products");
  await writeLocal(
    slug,
    "products",
    all.filter((p) => p.id !== id)
  );
}

export async function recordProductSale(
  slug: string,
  input: {
    productId: string;
    quantity: number;
    unitSaleCents?: number;
    feePercent?: number;
    paymentMethodName?: string;
    barberName?: string;
    customerName?: string;
    appointmentId?: string;
    date?: string;
  }
): Promise<ProductSaleRecord> {
  const products = await listProducts(slug);
  const product = products.find((p) => p.id === input.productId);
  if (!product) throw new Error("Produto não encontrado no estoque.");

  const quantity = Math.max(1, Math.round(Number(input.quantity) || 1));
  if (product.stockQty < quantity) {
    throw new Error(
      `Estoque insuficiente (${product.stockQty} disponível para "${product.name}").`
    );
  }

  const unitCostCents = product.costCents;
  const unitSaleCents =
    input.unitSaleCents !== undefined && Number(input.unitSaleCents) >= 0
      ? Math.round(Number(input.unitSaleCents))
      : product.saleCents;

  const totalCostCents = unitCostCents * quantity;
  const totalSaleCents = unitSaleCents * quantity;

  const rawFee = Number(input.feePercent ?? 0);
  const feePercent =
    Number.isFinite(rawFee) && rawFee >= 0 && rawFee <= 100
      ? Math.round(rawFee * 10000) / 10000
      : 0;
  const feeCents = Math.round(totalSaleCents * (feePercent / 100));
  const netSaleCents = Math.max(0, totalSaleCents - feeCents);
  const netProfitCents = netSaleCents - totalCostCents;

  const date =
    input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
      ? input.date
      : getFortalezaNow().dateStr;

  const record: ProductSaleRecord = {
    id: crypto.randomUUID(),
    productId: product.id,
    productName: product.name,
    quantity,
    unitCostCents,
    unitSaleCents,
    totalCostCents,
    totalSaleCents,
    feePercent,
    feeCents,
    netSaleCents,
    netProfitCents,
    ...(input.paymentMethodName?.trim()
      ? { paymentMethodName: input.paymentMethodName.trim().slice(0, 50) }
      : {}),
    ...(input.barberName?.trim()
      ? { barberName: input.barberName.trim().slice(0, 60) }
      : {}),
    ...(input.customerName?.trim()
      ? { customerName: input.customerName.trim().slice(0, 80) }
      : {}),
    ...(input.appointmentId?.trim()
      ? { appointmentId: input.appointmentId.trim().slice(0, 80) }
      : {}),
    date,
    createdAt: new Date().toISOString(),
  };

  // Salva venda e dá baixa no estoque
  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, "tenants", slug, "product_sales", record.id), record);
  } else {
    const all = await readLocal<ProductSaleRecord>(slug, "sales");
    all.unshift(record);
    await writeLocal(slug, "sales", all);
  }

  await upsertProduct(slug, {
    ...product,
    stockQty: Math.max(0, product.stockQty - quantity),
  });

  return record;
}

export async function deleteProductSale(
  slug: string,
  saleId: string
): Promise<void> {
  const sales = await listProductSales(slug);
  const target = sales.find((s) => s.id === saleId);

  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, "tenants", slug, "product_sales", saleId));
  } else {
    await writeLocal(
      slug,
      "sales",
      sales.filter((s) => s.id !== saleId)
    );
  }

  // Estorna quantidade para o estoque se o produto ainda existir
  if (target) {
    await adjustProductStock(slug, target.productId, target.quantity).catch(
      () => {}
    );
  }
}

const VALID_EXPENSE_CATS: ExpenseCategory[] = [
  "Equipamento",
  "Mantimento",
  "Fixo",
  "Manutenção",
  "Outro",
];

export async function createExpense(
  slug: string,
  input: {
    id?: string;
    title: string;
    category?: string;
    amountCents: number;
    date?: string;
    notes?: string;
    recurrence?: ExpenseRecurrence;
    recurrenceDay?: number;
    recurrenceMonth?: number;
  }
): Promise<ExpenseRecord> {
  const title = input.title.trim().slice(0, 100);
  if (title.length < 2) throw new Error("Informe a descrição do gasto.");

  const amountCents = Math.max(0, Math.round(Number(input.amountCents) || 0));
  if (amountCents <= 0) throw new Error("Informe um valor maior que zero.");

  const category = VALID_EXPENSE_CATS.includes(input.category as ExpenseCategory)
    ? (input.category as ExpenseCategory)
    : "Mantimento";

  const date =
    input.date && /^\d{4}-\d{2}-\d{2}$/.test(input.date)
      ? input.date
      : getFortalezaNow().dateStr;

  const recurrence: ExpenseRecurrence =
    input.recurrence === "monthly" || input.recurrence === "yearly"
      ? input.recurrence
      : "none";

  const [, mmStr, ddStr] = date.split("-");
  const recurrenceDay =
    recurrence !== "none"
      ? Math.max(1, Math.min(31, Math.round(Number(input.recurrenceDay) || Number(ddStr) || 1)))
      : undefined;
  const recurrenceMonth =
    recurrence === "yearly"
      ? Math.max(1, Math.min(12, Math.round(Number(input.recurrenceMonth) || Number(mmStr) || 1)))
      : undefined;

  const id = input.id?.trim() || crypto.randomUUID();
  const record: ExpenseRecord = {
    id,
    title,
    category,
    amountCents,
    date,
    ...(input.notes?.trim() ? { notes: input.notes.trim().slice(0, 240) } : {}),
    ...(recurrence !== "none"
      ? {
          recurrence,
          recurrenceDay,
          ...(recurrenceMonth !== undefined ? { recurrenceMonth } : {}),
          lastPaidDate: date,
        }
      : {}),
    createdAt: new Date().toISOString(),
  };

  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, "tenants", slug, "expenses", record.id), record);
  } else {
    const all = await readLocal<ExpenseRecord>(slug, "expenses");
    const idx = all.findIndex((e) => e.id === record.id);
    if (idx >= 0) all[idx] = record;
    else all.unshift(record);
    await writeLocal(slug, "expenses", all);
  }

  return record;
}

export async function markRecurringExpensePaid(
  slug: string,
  id: string
): Promise<ExpenseRecord> {
  const all = await listExpenses(slug);
  const target = all.find((e) => e.id === id);
  if (!target) throw new Error("Gasto não encontrado.");
  const todayStr = getFortalezaNow().dateStr;
  const updated: ExpenseRecord = { ...target, lastPaidDate: todayStr };
  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, "tenants", slug, "expenses", id), updated);
  } else {
    const next = all.map((e) => (e.id === id ? updated : e));
    await writeLocal(slug, "expenses", next);
  }
  if (target.date !== todayStr) {
    await createExpense(slug, {
      title: `${target.title} (Recorrente)`,
      category: target.category,
      amountCents: target.amountCents,
      date: todayStr,
      notes: target.notes,
      recurrence: "none",
    });
  }
  return updated;
}

export async function deleteExpense(slug: string, id: string): Promise<void> {
  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, "tenants", slug, "expenses", id));
    return;
  }
  const all = await readLocal<ExpenseRecord>(slug, "expenses");
  await writeLocal(
    slug,
    "expenses",
    all.filter((e) => e.id !== id)
  );
}
