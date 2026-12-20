import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  getTenant,
  getTenantByDomain,
  normalizeDomain,
  upsertTenant,
} from "@/lib/tenants-store";
import {
  addDomainToVercel,
  checkVercelDomainStatus,
  removeDomainFromVercel,
} from "@/lib/vercel-domains";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const domain = tenant.customDomain ?? "";
    const status = domain ? await checkVercelDomainStatus(domain) : null;
    return NextResponse.json({ customDomain: domain, status });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao consultar domínio." },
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
    await verifyTenantAdminRequest(request, slug);
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as { customDomain?: string };
    const nextDomain = normalizeDomain(body.customDomain ?? "");

    if (!nextDomain) {
      if (tenant.customDomain) {
        await removeDomainFromVercel(tenant.customDomain);
      }
      await upsertTenant({ ...tenant, customDomain: "" });
      return NextResponse.json({ customDomain: "", status: null });
    }

    if (nextDomain.endsWith(".vercel.app")) {
      return NextResponse.json(
        { error: "Informe um domínio próprio comprado (ex: suabarbearia.com.br)." },
        { status: 400 }
      );
    }

    const conflict = await getTenantByDomain(nextDomain);
    if (conflict && conflict.slug !== slug) {
      return NextResponse.json(
        { error: "Este domínio já está vinculado a outra barbearia." },
        { status: 409 }
      );
    }

    if (tenant.customDomain && tenant.customDomain !== nextDomain) {
      await removeDomainFromVercel(tenant.customDomain);
    }

    const status = await addDomainToVercel(nextDomain);
    await upsertTenant({ ...tenant, customDomain: nextDomain });

    return NextResponse.json({ customDomain: nextDomain, status });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao configurar domínio." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    if (tenant.customDomain) {
      await removeDomainFromVercel(tenant.customDomain);
    }
    await upsertTenant({ ...tenant, customDomain: "" });
    return NextResponse.json({ ok: true, customDomain: "" });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao remover domínio." },
      { status: 400 }
    );
  }
}
