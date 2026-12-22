import { NextRequest, NextResponse } from "next/server";
import { SAAS_INFO } from "@/config/barbershop";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  getUserAdminPreferences,
  saveUserAdminPreferences,
  type UserAdminPreferences,
} from "@/lib/user-preferences-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  new URL(request.url);
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug, {
      allowWhenLocked: true,
    });
    if (slug === SAAS_INFO.demoSlug && !user.isSuperAdmin) {
      return NextResponse.json({ preferences: {} });
    }
    const preferences = await getUserAdminPreferences(slug, user.email);
    return NextResponse.json({ preferences });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao carregar preferências." },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const user = await verifyTenantAdminRequest(request, slug, {
      allowWhenLocked: true,
    });
    const body = (await request.json()) as Partial<UserAdminPreferences>;
    if (slug === SAAS_INFO.demoSlug && !user.isSuperAdmin) {
      return NextResponse.json({ preferences: body });
    }
    const preferences = await saveUserAdminPreferences(slug, user.email, body);
    return NextResponse.json({ preferences });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao salvar preferências." },
      { status: 400 }
    );
  }
}
