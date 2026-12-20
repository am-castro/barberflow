import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { GALLERY_CATEGORIES, type GalleryCategory } from "@/config/barbershop";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase";

export interface GalleryImageRecord {
  id: string;
  title: string;
  category: GalleryCategory;
  caption: string;
  imageBase64: string;
  createdAt: string;
}

export interface CreateGalleryImageInput {
  title: string;
  category: string;
  caption?: string;
  imageBase64: string;
}

const MAX_BASE64_LENGTH = 750_000;

function localGalleryPath(slug: string) {
  return path.join(process.cwd(), `.local-tenant-${slug}-gallery.json`);
}

async function readLocalGallery(slug: string): Promise<GalleryImageRecord[]> {
  try {
    const raw = await fs.readFile(localGalleryPath(slug), "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocalGallery(
  slug: string,
  items: GalleryImageRecord[]
): Promise<void> {
  await fs.writeFile(
    localGalleryPath(slug),
    JSON.stringify(items, null, 2),
    "utf-8"
  );
}

export async function listGalleryImages(
  slug: string
): Promise<GalleryImageRecord[]> {
  let items: GalleryImageRecord[];
  const db = getFirestoreDb();
  if (db) {
    const snap = await getDocs(collection(db, "tenants", slug, "gallery"));
    items = snap.docs.map((d) => d.data() as GalleryImageRecord);
  } else {
    items = await readLocalGallery(slug);
  }

  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createGalleryImage(
  slug: string,
  input: CreateGalleryImageInput
): Promise<GalleryImageRecord> {
  const title = input.title.trim();
  if (title.length < 2) {
    throw new Error("Informe um título para a imagem.");
  }

  const category = GALLERY_CATEGORIES.includes(input.category as GalleryCategory)
    ? (input.category as GalleryCategory)
    : "Fade";

  const imageBase64 = input.imageBase64.trim();
  if (
    !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(imageBase64)
  ) {
    throw new Error("Formato de imagem inválido. Use JPG, PNG ou WebP.");
  }

  if (imageBase64.length > MAX_BASE64_LENGTH) {
    throw new Error("Imagem muito grande para o Firestore.");
  }

  const record: GalleryImageRecord = {
    id: crypto.randomUUID(),
    title: title.slice(0, 80),
    category,
    caption: (input.caption ?? "").trim().slice(0, 200),
    imageBase64,
    createdAt: new Date().toISOString(),
  };

  const db = getFirestoreDb();
  if (db) {
    await setDoc(doc(db, "tenants", slug, "gallery", record.id), record);
  } else {
    const all = await readLocalGallery(slug);
    all.unshift(record);
    await writeLocalGallery(slug, all);
  }

  return record;
}

export async function deleteGalleryImage(
  slug: string,
  id: string
): Promise<void> {
  const db = getFirestoreDb();
  if (db) {
    await deleteDoc(doc(db, "tenants", slug, "gallery", id));
    return;
  }

  const all = await readLocalGallery(slug);
  await writeLocalGallery(
    slug,
    all.filter((item) => item.id !== id)
  );
}

export function getGalleryStorageInfo() {
  return {
    storageMode: isFirebaseConfigured() ? "firebase" : "local",
  };
}
