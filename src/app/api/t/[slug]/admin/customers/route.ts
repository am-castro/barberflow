import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  deleteCustomer,
  listCustomers,
  upsertCustomer,
} from "@/lib/customers-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const customers = await listCustomers(slug);
    return NextResponse.json({ customers });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao listar clientes.",
      },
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
    const body = (await request.json()) as {
      phone?: string;
      name?: string;
      notes?: string;
      birthDate?: string;
    };
    const customer = await upsertCustomer(slug, {
      phone: body.phone ?? "",
      name: body.name ?? "",
      notes: body.notes ?? "",
      birthDate: typeof body.birthDate === "string" ? body.birthDate : undefined,
    });
    return NextResponse.json({ customer }, { status: 201 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Erro ao salvar cliente.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  try {
    const { slug } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const phone = searchParams.get("phone") ?? "";
    await deleteCustomer(slug, phone);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Erro ao remover cliente.",
      },
      { status: 400 }
    );
  }
}
