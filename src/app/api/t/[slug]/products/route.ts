import { NextRequest, NextResponse } from "next/server";
import { listPublicActiveProducts } from "@/lib/inventory-store";
import { getTenant } from "@/lib/tenants-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { searchParams } = new URL(request.url);
  void searchParams;
  try {
    const { slug } = await context.params;
    const tenant = await getTenant(slug);
    if (!tenant) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }
    if (!tenant.active) {
      return NextResponse.json(
        { error: "Barbearia inativa.", inactive: true },
        { status: 403 }
      );
    }
    const products = await listPublicActiveProducts(slug);
    return NextResponse.json({ products });
  } catch {
    return NextResponse.json(
      { error: "Erro ao carregar produtos." },
      { status: 500 }
    );
  }
}
