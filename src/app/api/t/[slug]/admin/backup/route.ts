import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  buildBackupPayload,
  listDailyCloudBackups,
  restoreBackupPayload,
} from "@/lib/backup-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug);
    const listMode = searchParams.get("list");

    if (listMode === "snapshots") {
      const snapshots = await listDailyCloudBackups(slug);
      return NextResponse.json({ snapshots });
    }

    const includeGallery = searchParams.get("gallery") !== "0";
    const backup = await buildBackupPayload(slug, user.email, includeGallery);
    return NextResponse.json({ backup });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao gerar backup." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const body = (await request.json()) as { backup?: unknown } | unknown;
    const payload =
      body && typeof body === "object" && "backup" in body
        ? (body as { backup: unknown }).backup
        : body;

    const summary = await restoreBackupPayload(slug, payload);
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao importar backup.",
      },
      { status: 400 }
    );
  }
}
