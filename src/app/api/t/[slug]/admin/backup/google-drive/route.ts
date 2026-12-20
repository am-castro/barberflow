import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import { uploadBackupToGoogleDrive } from "@/lib/backup-store";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug);
    const body = (await request.json()) as { accessToken?: string };
    const accessToken = (body.accessToken ?? "").trim();
    if (!accessToken) {
      return NextResponse.json(
        { error: "Token de acesso do Google Drive não informado." },
        { status: 400 }
      );
    }

    const result = await uploadBackupToGoogleDrive(
      slug,
      accessToken,
      user.email
    );
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao enviar backup para o Google Drive.",
      },
      { status: 400 }
    );
  }
}
