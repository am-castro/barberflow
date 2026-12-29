import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  adminDeleteAppointment,
  adminUpdateAppointment,
  type AdminUpdateAppointmentInput,
  type LinkedProductSale,
} from "@/lib/appointments-store";
import { recordProductSale } from "@/lib/inventory-store";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    const body = (await request.json()) as AdminUpdateAppointmentInput & {
      addProductSales?: Array<{ productId: string; quantity: number }>;
    };
    const { addProductSales, ...updatePayload } = body;
    let appointment = await adminUpdateAppointment(slug, id, updatePayload);

    if (
      appointment.paid &&
      Array.isArray(addProductSales) &&
      addProductSales.length > 0
    ) {
      const newlyLinked: LinkedProductSale[] = [];
      for (const item of addProductSales) {
        const qty = Math.max(0, Math.round(Number(item?.quantity) || 0));
        if (!item?.productId || qty <= 0) continue;
        const sale = await recordProductSale(slug, {
          productId: String(item.productId),
          quantity: qty,
          feePercent: appointment.feePercent ?? 0,
          paymentMethodName: appointment.paymentMethodName ?? "",
          barberName: appointment.barberName,
          customerName: appointment.customerName,
          appointmentId: appointment.id,
          date: appointment.date,
        });
        newlyLinked.push({
          saleId: sale.id,
          productId: sale.productId,
          productName: sale.productName,
          quantity: sale.quantity,
          totalSaleCents: sale.totalSaleCents,
        });
      }
      if (newlyLinked.length > 0) {
        appointment = await adminUpdateAppointment(slug, id, {
          linkedProductSales: [
            ...(appointment.linkedProductSales ?? []),
            ...newlyLinked,
          ],
        });
      }
    }

    return NextResponse.json({ appointment });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao atualizar agendamento.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
    await verifyTenantAdminRequest(request, slug);
    await adminDeleteAppointment(slug, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erro ao excluir agendamento.",
      },
      { status: 400 }
    );
  }
}
