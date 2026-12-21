import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  getUsageAnalytics,
  resetUsageAnalytics,
  trackScreenUsage,
} from "@/lib/usage-analytics-store";

const DEV_ANALYTICS_EMAIL = "antoniomarcos.mc36@gmail.com";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  void searchParams;
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug);
    if (user.email.toLowerCase() !== DEV_ANALYTICS_EMAIL) {
      return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
    }
    const screens = await getUsageAnalytics(slug);
    return NextResponse.json({ screens });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao carregar estatísticas de uso." },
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
    const user = await verifyTenantAdminRequest(request, slug);
    if (user.email.toLowerCase() === DEV_ANALYTICS_EMAIL) {
      return NextResponse.json({ ok: true, ignored: true });
    }
    const body = (await request.json()) as { screenKey?: string; label?: string };
    await trackScreenUsage(
      slug,
      String(body.screenKey ?? ""),
      String(body.label ?? "")
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug);
    if (user.email.toLowerCase() !== DEV_ANALYTICS_EMAIL) {
      return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
    }
    await resetUsageAnalytics(slug);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Erro ao zerar dados." }, { status: 500 });
  }
}
