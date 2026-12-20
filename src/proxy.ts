import { NextRequest, NextResponse } from "next/server";

const domainCache = new Map<string, { slug: string | null; exp: number }>();

function isPlatformHost(host: string): boolean {
  const clean = host.toLowerCase().replace(/:\d+$/, "");
  return (
    !clean ||
    clean === "localhost" ||
    clean === "127.0.0.1" ||
    clean.endsWith(".vercel.app")
  );
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  if (isPlatformHost(host)) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  // Ignora APIs, assets internos, auth proxy e arquivos estáticos
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/__/") ||
    pathname.startsWith("/master") ||
    /\.[a-zA-Z0-9]+$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  const cleanHost = host.toLowerCase().replace(/:\d+$/, "");
  const now = Date.now();
  let slug: string | null = null;

  const cached = domainCache.get(cleanHost);
  if (cached && cached.exp > now) {
    slug = cached.slug;
  } else {
    try {
      const lookupUrl = new URL(
        `/api/domain-lookup?host=${encodeURIComponent(cleanHost)}`,
        request.url
      );
      const res = await fetch(lookupUrl, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { slug?: string | null };
        slug = data.slug ?? null;
      }
    } catch {
      slug = null;
    }
    domainCache.set(cleanHost, { slug, exp: now + 60_000 });
  }

  if (!slug) {
    return NextResponse.next();
  }

  // Se o path já começa com /{slug}, deixa seguir normalmente
  if (pathname === `/${slug}` || pathname.startsWith(`/${slug}/`)) {
    return NextResponse.next();
  }

  // Reescreve internamente mantendo a URL limpa no navegador do cliente:
  // barbearia.com.br/         -> /{slug}
  // barbearia.com.br/agendar  -> /{slug}/agendar
  // barbearia.com.br/admin    -> /{slug}/admin
  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? `/${slug}` : `/${slug}${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
