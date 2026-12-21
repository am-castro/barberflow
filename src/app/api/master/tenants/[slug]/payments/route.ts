import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifySuperAdminRequest } from "@/lib/admin-auth";
import { recordTenantPayment } from "@/lib/tenants-store";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await verifySuperAdminRequest(request);
    const { slug } = await context.params;
    const body = (await request.json()) as {
      monthRef?: string;
      amountCents?: number;
      method?: string;
      notes?: string;
      advanceNextDueDate?: boolean;
    };

    const tenant = await recordTenantPayment(slug, {
      monthRef: body.monthRef ?? "",
      amountCents: Number(body.amountCents ?? 0),
      method: body.method ?? "Pix",
      notes: body.notes ?? "",
      advanceNextDueDate: body.advanceNextDueDate !== false,
    });
    return NextResponse.json({ tenant }, { status: 201 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao registrar pagamento.",
      },
      { status: 400 }
    );
  }
}
