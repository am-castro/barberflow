import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyFirebaseUser } from "@/lib/admin-auth";
import { addDaysIso } from "@/lib/billing";
import { getFortalezaNow } from "@/lib/schedule";
import {
  getDefaultScheduleSettings,
  saveScheduleSettings,
} from "@/lib/settings-store";
import {
  getTenant,
  isValidTenantSlug,
  listTenants,
  sanitizeSlug,
  upsertTenant,
  type TenantPlan,
} from "@/lib/tenants-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  void searchParams;

  try {
    const user = await verifyFirebaseUser(request);
    const all = await listTenants();
    const myTenants = all.filter((t) =>
      t.adminEmails.some((e) => e.toLowerCase() === user.email.toLowerCase())
    );

    return NextResponse.json({
      user,
      tenants: myTenants.map((t) => ({
        slug: t.slug,
        name: t.name,
        plan: t.plan,
        active: t.active,
        logoUrl: t.logoUrl,
        nextDueDate: t.nextDueDate,
        trialEndsAt: t.trialEndsAt,
      })),
    });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Erro ao verificar suas barbearias." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await verifyFirebaseUser(request);
    const body = (await request.json()) as {
      name?: string;
      slug?: string;
      whatsappPhone?: string;
      address?: string;
      plan?: string;
      acceptedTerms?: boolean;
    };

    if (!body.acceptedTerms) {
      return NextResponse.json(
        { error: "É necessário aceitar os Termos de Uso para continuar." },
        { status: 400 }
      );
    }

    const name = String(body.name ?? "").trim();
    if (name.length < 2) {
      return NextResponse.json(
        { error: "Informe o nome da sua barbearia (mínimo 2 caracteres)." },
        { status: 400 }
      );
    }

    const desiredSlug = sanitizeSlug(String(body.slug || name));
    if (!isValidTenantSlug(desiredSlug)) {
      return NextResponse.json(
        {
          error:
            "Link da barbearia inválido. Use de 3 a 40 letras minúsculas, números ou hífen (ex: barbearia-silva).",
        },
        { status: 400 }
      );
    }

    const existing = await getTenant(desiredSlug);
    if (existing) {
      return NextResponse.json(
        {
          error: `O link "/${desiredSlug}" já está em uso. Escolha outro endereço (ex: ${desiredSlug}-barber).`,
        },
        { status: 409 }
      );
    }

    const plan: TenantPlan =
      body.plan === "essencial" ||
      body.plan === "profissional" ||
      body.plan === "multi"
        ? body.plan
        : "profissional";

    const todayIso = getFortalezaNow().dateStr;
    const trialEndsAt = addDaysIso(todayIso, 30);

    const tenant = await upsertTenant({
      slug: desiredSlug,
      name,
      address: String(body.address ?? "").trim(),
      plan,
      active: true,
      adminEmails: [user.email],
      trialEndsAt,
      nextDueDate: trialEndsAt,
    });

    const phoneDigits = String(body.whatsappPhone ?? "").replace(/\D/g, "");
    if (phoneDigits.length >= 10) {
      const defaults = getDefaultScheduleSettings();
      await saveScheduleSettings(tenant.slug, {
        ...defaults,
        whatsappPhone: phoneDigits,
      });
    }

    return NextResponse.json(
      {
        tenant: {
          slug: tenant.slug,
          name: tenant.name,
          plan: tenant.plan,
          trialEndsAt: tenant.trialEndsAt,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Erro ao criar sua barbearia.",
      },
      { status: 400 }
    );
  }
}
