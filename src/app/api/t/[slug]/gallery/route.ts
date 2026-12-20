import { NextRequest, NextResponse } from "next/server";
import { AdminAuthError, verifyTenantAdminRequest } from "@/lib/admin-auth";
import {
  createGalleryImage,
  listGalleryImages,
} from "@/lib/gallery-store";
import { getTenant, isValidTenantSlug } from "@/lib/tenants-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (!isValidTenantSlug(slug)) {
      return NextResponse.json({ error: "Barbearia inválida." }, { status: 400 });
    }
    const tenant = await getTenant(slug);
    if (!tenant || !tenant.active) {
      return NextResponse.json(
        { error: "Barbearia não encontrada." },
        { status: 404 }
      );
    }

    const images = await listGalleryImages(slug);
    return NextResponse.json({ images });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao carregar galeria." },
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
      title?: string;
      category?: string;
      caption?: string;
      imageBase64?: string;
    };

    const image = await createGalleryImage(slug, {
      title: body.title ?? "",
      category: body.category ?? "Fade",
      caption: body.caption ?? "",
      imageBase64: body.imageBase64 ?? "",
    });
    return NextResponse.json({ image }, { status: 201 });
  } catch (err) {
    if (err instanceof AdminAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao salvar imagem." },
      { status: 400 }
    );
  }
}
