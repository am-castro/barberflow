import { NextRequest, NextResponse } from "next/server";
import { getTenantByDomain } from "@/lib/tenants-store";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  try {
    const host = searchParams.get("host") ?? "";
    if (!host) {
      return NextResponse.json({ slug: null });
    }
    const tenant = await getTenantByDomain(host);
    return NextResponse.json({ slug: tenant?.slug ?? null });
  } catch {
    return NextResponse.json({ slug: null });
  }
}
