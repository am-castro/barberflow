import { NextRequest, NextResponse } from "next/server";
import { saveDailyCloudBackup } from "@/lib/backup-store";
import { listTenants } from "@/lib/tenants-store";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (secret) {
    const auth = request.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const tenants = await listTenants();
    const activeTenants = tenants.filter((t) => t.active);
    const summaries = await Promise.all(
      activeTenants.map((t) =>
        saveDailyCloudBackup(t.slug, "vercel-cron-diario").then((s) => ({
          slug: t.slug,
          ...s,
        }))
      )
    );
    return NextResponse.json({ ok: true, count: summaries.length, summaries });
  } catch (error) {
    console.error("Daily backup cron error:", error);
    return NextResponse.json(
      { error: "Erro ao executar backup diário." },
      { status: 500 }
    );
  }
}
