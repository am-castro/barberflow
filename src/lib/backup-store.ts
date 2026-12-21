import fs from "fs/promises";
import path from "path";
import { collection, deleteDoc, doc, getDocs, setDoc } from "firebase/firestore";
import {
  listAllAppointments,
  type AppointmentRecord,
} from "@/lib/appointments-store";
import { getCatalog, saveCatalog, type CatalogData } from "@/lib/catalog-store";
import {
  listCustomers,
  upsertCustomer,
  type CustomerRecord,
} from "@/lib/customers-store";
import { getFirestoreDb } from "@/lib/firebase";
import {
  listGalleryImages,
  type GalleryImageRecord,
} from "@/lib/gallery-store";
import { getFortalezaNow } from "@/lib/schedule";
import {
  getScheduleSettings,
  saveScheduleSettings,
  type BarbershopScheduleSettings,
} from "@/lib/settings-store";
import { getTenant, updateTenantAdminEmails } from "@/lib/tenants-store";

export interface BackupPayload {
  version: number;
  app: "navalhete";
  slug: string;
  barbershopName: string;
  exportedAt: string;
  exportedBy: string;
  appointments: AppointmentRecord[];
  customers: CustomerRecord[];
  catalog: CatalogData;
  settings: BarbershopScheduleSettings;
  gallery: GalleryImageRecord[];
  admins: string[];
}

export interface DailyCloudBackupSummary {
  id: string;
  createdAt: string;
  createdBy: string;
  appointmentsCount: number;
  customersCount: number;
  servicesCount: number;
  barbersCount: number;
}

const BACKUP_RETENTION_DAYS = 7;

function localBackupsPath(slug: string) {
  return path.join(process.cwd(), `.local-tenant-${slug}-backups.json`);
}

function subtractDaysFromDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() - days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function extractDateFromBackupName(name: string): string | null {
  const match = name.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

async function pruneOldGoogleDriveBackups(
  accessToken: string,
  folderId: string,
  keepFileId: string,
  todayDateStr: string
): Promise<number> {
  const query = encodeURIComponent(
    `'${folderId}' in parents and trashed=false and mimeType='application/json'`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=createdTime%20desc&fields=files(id,name,createdTime)&pageSize=100`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }
  );
  if (!res.ok) return 0;

  const data = (await res.json()) as {
    files?: Array<{ id: string; name?: string; createdTime?: string }>;
  };
  const files = data.files ?? [];
  const cutoffDateStr = subtractDaysFromDateStr(todayDateStr, BACKUP_RETENTION_DAYS);
  const cutoffMs = Date.now() - BACKUP_RETENTION_DAYS * 24 * 60 * 60 * 1000;

  let keptCount = 1;
  let prunedCount = 0;

  for (const file of files) {
    if (!file.id || file.id === keepFileId) continue;

    const fileDate = file.name ? extractDateFromBackupName(file.name) : null;
    const isOldByDate = fileDate
      ? fileDate <= cutoffDateStr
      : file.createdTime
        ? new Date(file.createdTime).getTime() <= cutoffMs
        : false;

    if (isOldByDate || keptCount >= BACKUP_RETENTION_DAYS) {
      try {
        const delRes = await fetch(
          `https://www.googleapis.com/drive/v3/files/${file.id}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        if (delRes.ok) prunedCount++;
      } catch {
        // ignore individual delete failures
      }
    } else {
      keptCount++;
    }
  }

  return prunedCount;
}

export async function buildBackupPayload(
  slug: string,
  exportedBy: string,
  includeGallery = true
): Promise<BackupPayload> {
  const [tenant, appointments, customers, catalog, settings, gallery] =
    await Promise.all([
      getTenant(slug),
      listAllAppointments(slug),
      listCustomers(slug),
      getCatalog(slug),
      getScheduleSettings(slug),
      includeGallery ? listGalleryImages(slug) : Promise.resolve([]),
    ]);

  return {
    version: 1,
    app: "navalhete",
    slug,
    barbershopName: tenant?.name ?? slug,
    exportedAt: new Date().toISOString(),
    exportedBy,
    appointments,
    customers,
    catalog,
    settings,
    gallery,
    admins: tenant?.adminEmails ?? [],
  };
}

export async function restoreBackupPayload(
  slug: string,
  raw: unknown
): Promise<{
  appointmentsRestored: number;
  customersRestored: number;
  galleryRestored: number;
  servicesRestored: number;
  barbersRestored: number;
}> {
  if (!raw || typeof raw !== "object") {
    throw new Error("Arquivo de backup inválido.");
  }

  const data = raw as Partial<BackupPayload>;
  const db = getFirestoreDb();
  let appointmentsRestored = 0;
  let customersRestored = 0;
  let galleryRestored = 0;

  if (data.settings && typeof data.settings === "object") {
    await saveScheduleSettings(slug, data.settings);
  }

  let servicesRestored = 0;
  let barbersRestored = 0;
  if (data.catalog && typeof data.catalog === "object") {
    const savedCat = await saveCatalog(slug, {
      services: Array.isArray(data.catalog.services)
        ? data.catalog.services
        : undefined,
      barbers: Array.isArray(data.catalog.barbers)
        ? data.catalog.barbers
        : undefined,
    });
    servicesRestored = savedCat.services.length;
    barbersRestored = savedCat.barbers.length;
  }

  if (Array.isArray(data.admins)) {
    await updateTenantAdminEmails(
      slug,
      data.admins.map((e) => String(e ?? ""))
    ).catch(() => {});
  }

  if (Array.isArray(data.customers)) {
    for (const c of data.customers) {
      if (c && typeof c.phone === "string" && typeof c.name === "string") {
        try {
          await upsertCustomer(slug, {
            phone: c.phone,
            name: c.name,
            notes: c.notes ?? "",
          });
          customersRestored++;
        } catch {
          // skip
        }
      }
    }
  }

  if (Array.isArray(data.appointments)) {
    if (db) {
      for (const a of data.appointments) {
        if (a && typeof a.id === "string" && a.id.trim()) {
          await setDoc(doc(db, "tenants", slug, "appointments", a.id), a);
          appointmentsRestored++;
        }
      }
    } else {
      await fs.writeFile(
        path.join(process.cwd(), `.local-tenant-${slug}-appointments.json`),
        JSON.stringify(data.appointments, null, 2),
        "utf-8"
      );
      appointmentsRestored = data.appointments.length;
    }
  }

  if (Array.isArray(data.gallery) && data.gallery.length > 0) {
    if (db) {
      for (const g of data.gallery) {
        if (
          g &&
          typeof g.id === "string" &&
          typeof g.imageBase64 === "string"
        ) {
          await setDoc(doc(db, "tenants", slug, "gallery", g.id), g);
          galleryRestored++;
        }
      }
    } else {
      await fs.writeFile(
        path.join(process.cwd(), `.local-tenant-${slug}-gallery.json`),
        JSON.stringify(data.gallery, null, 2),
        "utf-8"
      );
      galleryRestored = data.gallery.length;
    }
  }

  return {
    appointmentsRestored,
    customersRestored,
    galleryRestored,
    servicesRestored,
    barbersRestored,
  };
}

export async function saveDailyCloudBackup(
  slug: string,
  createdBy = "cron-automatico"
): Promise<DailyCloudBackupSummary> {
  const { dateStr } = getFortalezaNow();
  const payload = await buildBackupPayload(slug, createdBy, false);
  const record = {
    id: dateStr,
    createdAt: payload.exportedAt,
    createdBy,
    appointmentsCount: payload.appointments.length,
    customersCount: payload.customers.length,
    servicesCount: payload.catalog.services.length,
    barbersCount: payload.catalog.barbers.length,
    payload,
  };

  const db = getFirestoreDb();
  const cutoffDateStr = subtractDaysFromDateStr(dateStr, BACKUP_RETENTION_DAYS);

  if (db) {
    await setDoc(doc(db, "tenants", slug, "backups", dateStr), record);

    // Retention policy: keep at most 7 days and delete backups aged >= 7 days
    try {
      const snap = await getDocs(collection(db, "tenants", slug, "backups"));
      const allIds = snap.docs
        .map((d) => String(d.data().id ?? d.id))
        .sort((a, b) => b.localeCompare(a));

      let keptCount = 0;
      for (const id of allIds) {
        if (id === dateStr) {
          keptCount++;
          continue;
        }
        const isExpired = /^\d{4}-\d{2}-\d{2}$/.test(id) && id <= cutoffDateStr;
        if (isExpired || keptCount >= BACKUP_RETENTION_DAYS) {
          await deleteDoc(doc(db, "tenants", slug, "backups", id)).catch(
            () => {}
          );
        } else {
          keptCount++;
        }
      }
    } catch {
      // ignore retention cleanup error
    }
  } else {
    let existing: Array<typeof record> = [];
    try {
      const raw = await fs.readFile(localBackupsPath(slug), "utf-8");
      existing = JSON.parse(raw);
    } catch {
      existing = [];
    }
    const filtered = existing
      .filter((b) => b.id !== dateStr && b.id > cutoffDateStr)
      .sort((a, b) => b.id.localeCompare(a.id));
    filtered.unshift(record);
    await fs.writeFile(
      localBackupsPath(slug),
      JSON.stringify(filtered.slice(0, BACKUP_RETENTION_DAYS), null, 2),
      "utf-8"
    );
  }

  return {
    id: record.id,
    createdAt: record.createdAt,
    createdBy: record.createdBy,
    appointmentsCount: record.appointmentsCount,
    customersCount: record.customersCount,
    servicesCount: record.servicesCount,
    barbersCount: record.barbersCount,
  };
}

export async function listDailyCloudBackups(
  slug: string
): Promise<DailyCloudBackupSummary[]> {
  const db = getFirestoreDb();
  if (db) {
    const snap = await getDocs(collection(db, "tenants", slug, "backups"));
    return snap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: String(x.id ?? d.id),
          createdAt: String(x.createdAt ?? ""),
          createdBy: String(x.createdBy ?? ""),
          appointmentsCount: Number(x.appointmentsCount ?? 0),
          customersCount: Number(x.customersCount ?? 0),
          servicesCount: Number(x.servicesCount ?? 0),
          barbersCount: Number(x.barbersCount ?? 0),
        };
      })
      .sort((a, b) => b.id.localeCompare(a.id))
      .slice(0, BACKUP_RETENTION_DAYS);
  }

  try {
    const raw = await fs.readFile(localBackupsPath(slug), "utf-8");
    const list = JSON.parse(raw) as DailyCloudBackupSummary[];
    return list
      .sort((a, b) => b.id.localeCompare(a.id))
      .slice(0, BACKUP_RETENTION_DAYS);
  } catch {
    return [];
  }
}

export async function uploadBackupToGoogleDrive(
  slug: string,
  accessToken: string,
  adminEmail: string
): Promise<{
  fileId: string;
  fileName: string;
  webViewLink: string;
  uploadedAt: string;
  prunedCount: number;
}> {
  const { dateStr } = getFortalezaNow();
  const payload = await buildBackupPayload(slug, adminEmail, true);
  const folderName = `Navalhete Backups - ${payload.barbershopName}`;
  const fileName = `${slug}-backup-${dateStr}.json`;
  const jsonContent = JSON.stringify(payload, null, 2);

  const folderQuery = encodeURIComponent(
    `name='${folderName.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${folderQuery}&fields=files(id,name)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }
  );

  if (!searchRes.ok) {
    throw new Error(
      "Não foi possível acessar o Google Drive. Verifique se a Google Drive API está ativa e tente novamente."
    );
  }

  const searchData = (await searchRes.json()) as {
    files?: Array<{ id: string }>;
  };
  let folderId = searchData.files?.[0]?.id;

  if (!folderId) {
    const createFolderRes = await fetch(
      "https://www.googleapis.com/drive/v3/files?fields=id",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: folderName,
          mimeType: "application/vnd.google-apps.folder",
        }),
      }
    );
    if (!createFolderRes.ok) {
      throw new Error("Não foi possível criar pasta de backup no Google Drive.");
    }
    folderId = ((await createFolderRes.json()) as { id: string }).id;
  }

  // Check if today's backup file already exists in the folder (update instead of duplicating)
  const existingFileQuery = encodeURIComponent(
    `name='${fileName.replace(/'/g, "\\'")}' and '${folderId}' in parents and trashed=false`
  );
  const existingFileRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${existingFileQuery}&fields=files(id,webViewLink)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }
  );
  const existingFileData = existingFileRes.ok
    ? ((await existingFileRes.json()) as {
        files?: Array<{ id: string; webViewLink?: string }>;
      })
    : { files: [] };
  const existingFileId = existingFileData.files?.[0]?.id;

  const boundary = "navalhete_backup_boundary_99412";
  const metadata = existingFileId
    ? { name: fileName, mimeType: "application/json" }
    : { name: fileName, mimeType: "application/json", parents: [folderId] };

  const multipartBody = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    jsonContent,
    `--${boundary}--`,
  ].join("\r\n");

  const uploadUrl = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart&fields=id,name,webViewLink`
    : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink";

  const uploadRes = await fetch(uploadUrl, {
    method: existingFileId ? "PATCH" : "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!uploadRes.ok) {
    throw new Error("Falha ao enviar backup para o Google Drive.");
  }

  const uploaded = (await uploadRes.json()) as {
    id: string;
    name: string;
    webViewLink?: string;
  };
  const uploadedAt = new Date().toISOString();
  const webViewLink =
    uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`;

  // Retention policy: prune Google Drive backups aged >= 7 days or beyond 7 files
  const prunedCount = await pruneOldGoogleDriveBackups(
    accessToken,
    folderId,
    uploaded.id,
    dateStr
  ).catch(() => 0);

  await saveScheduleSettings(slug, {
    lastDriveBackupAt: uploadedAt,
    lastDriveBackupEmail: adminEmail,
    lastDriveBackupUrl: webViewLink,
  });

  await saveDailyCloudBackup(slug, adminEmail).catch(() => {});

  return {
    fileId: uploaded.id,
    fileName: uploaded.name || fileName,
    webViewLink,
    uploadedAt,
    prunedCount,
  };
}
