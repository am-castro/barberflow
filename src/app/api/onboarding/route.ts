import { NextRequest, NextResponse } from "next/server";
import type { BookingMode } from "@/config/barbershop";
import { AdminAuthError, verifyFirebaseUser } from "@/lib/admin-auth";
import { addDaysIso } from "@/lib/billing";
import { listPartners } from "@/lib/partners-store";
import { getFortalezaNow } from "@/lib/schedule";
import {
  getDefaultScheduleSettings,
  saveScheduleSettings,
} from "@/lib/settings-store";
import {
  getTenant,
  getTenantByInviteCode,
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
      tagline?: string;
      logoUrl?: string;
      ownerName?: string;
      documentId?: string;
      whatsappPhone?: string;
      address?: string;
      bookingMode?: BookingMode;
      weekdayOpen?: string;
      weekdayClose?: string;
      saturdayOpen?: string;
      saturdayClose?: string;
      plan?: string;
      acceptedTerms?: boolean;
      referralCode?: string;
      referredByPartnerCode?: string;
      referredByInviteCode?: string;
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

    const ownerName = String(body.ownerName ?? user.displayName ?? "").trim();
    if (ownerName.length < 2) {
      return NextResponse.json(
        { error: "Informe o nome completo do responsável." },
        { status: 400 }
      );
    }

    const docDigits = String(body.documentId ?? "").replace(/\D/g, "");
    if (docDigits.length !== 11 && docDigits.length !== 14) {
      return NextResponse.json(
        { error: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido." },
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

    let partnerCode = String(body.referredByPartnerCode ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    let inviteCode = String(body.referredByInviteCode ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    const manualCode = String(body.referralCode ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");

    let referredByTenantSlug: string | undefined;

    if (manualCode) {
      const partners = await listPartners();
      const matchedPartner = partners.find(
        (p) => p.active && p.referralCode.toUpperCase() === manualCode
      );
      if (matchedPartner) {
        partnerCode = matchedPartner.referralCode;
        inviteCode = "";
      } else {
        const refShop = await getTenantByInviteCode(manualCode);
        if (refShop && refShop.slug !== desiredSlug) {
          referredByTenantSlug = refShop.slug;
          partnerCode = "";
        } else {
          // Mesmo se parceiro ainda não foi encontrado, guarda como partnerCode se não bateu com convite
          partnerCode = manualCode;
        }
      }
    }

    if (!partnerCode && !referredByTenantSlug && inviteCode) {
      const refTenant = await getTenantByInviteCode(inviteCode);
      if (refTenant && refTenant.slug !== desiredSlug) {
        referredByTenantSlug = refTenant.slug;
      }
    }

    const tenant = await upsertTenant({
      slug: desiredSlug,
      name,
      ...(body.tagline?.trim() ? { tagline: body.tagline.trim() } : {}),
      ...(body.logoUrl?.trim() ? { logoUrl: body.logoUrl.trim() } : {}),
      address: String(body.address ?? "").trim(),
      ownerName,
      documentId: String(body.documentId ?? "").trim(),
      plan,
      active: true,
      adminEmails: [user.email],
      trialEndsAt,
      nextDueDate: trialEndsAt,
      ...(partnerCode ? { referredByPartnerCode: partnerCode } : {}),
      ...(referredByTenantSlug ? { referredByTenantSlug } : {}),
    });

    const defaults = getDefaultScheduleSettings();
    const phoneDigits = String(body.whatsappPhone ?? "").replace(/\D/g, "");
    const bookingMode: BookingMode =
      body.bookingMode === "whatsapp_manual"
        ? "whatsapp_manual"
        : "direct_confirm";

    const validTime = (t: unknown, fallback: string) =>
      typeof t === "string" && /^\d{2}:\d{2}$/.test(t) ? t : fallback;

    const wdOpen = validTime(body.weekdayOpen, "09:00");
    const wdClose = validTime(body.weekdayClose, "19:00");
    const satOpen = validTime(body.saturdayOpen, "09:00");
    const satClose = validTime(body.saturdayClose, "17:00");

    const openingHours = defaults.openingHours.map((d) => {
      if (d.dayOfWeek >= 1 && d.dayOfWeek <= 5) {
        return { ...d, open: wdOpen, close: wdClose };
      }
      if (d.dayOfWeek === 6) {
        return { ...d, open: satOpen, close: satClose };
      }
      return d;
    });

    await saveScheduleSettings(tenant.slug, {
      ...defaults,
      ...(phoneDigits.length >= 10 ? { whatsappPhone: phoneDigits } : {}),
      bookingMode,
      openingHours,
    });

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
