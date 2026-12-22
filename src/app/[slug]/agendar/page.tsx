"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Scissors,
} from "lucide-react";
import { AppShell, type TenantPublicInfo } from "@/components/AppShell";
import { BarbershopInfoSection } from "@/components/BarbershopInfoSection";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  applyTenantAccentColor,
  resetTenantAccentColor,
} from "@/lib/accent-theme";

function TenantBookingContent() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug ?? "");

  const [tenant, setTenant] = useState<TenantPublicInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    fetch(`/api/t/${encodeURIComponent(slug)}/info`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Barbearia não encontrada.");
        if (active) setTenant(data.tenant as TenantPublicInfo);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : "Barbearia indisponível."
          );
          setTenant(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (tenant?.accentColor) {
      applyTenantAccentColor(tenant.accentColor);
    }
    return () => {
      resetTenantAccentColor();
    };
  }, [tenant?.accentColor]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2.5">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
        Carregando agenda...
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] p-4">
        <div className="max-w-md w-full rounded-3xl border border-zinc-800 bg-zinc-950 p-8 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl uppercase tracking-wide text-white">
            Site Temporariamente Indisponível
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {errorMsg ||
              "Este estabelecimento está temporariamente inativo no momento. O responsável já foi notificado para regularizar o acesso."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0b] text-zinc-100">
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <Link
            href={`/${tenant.slug}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-300 hover:text-orange-400 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para {tenant.name}
          </Link>
          <div className="flex items-center gap-2">
            <Scissors className="w-4 h-4 text-orange-400" />
            <span className="font-display text-sm uppercase tracking-wider text-white">
              Agendamento
            </span>
            <ThemeToggle className="w-8 h-8" />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 space-y-6">
        <BarbershopInfoSection tenant={tenant} />
        <Suspense
          fallback={
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-8 flex items-center justify-center gap-2 text-sm text-zinc-400">
              <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
              Preparando horários...
            </div>
          }
        >
          <AppShell tenant={tenant} />
        </Suspense>
      </main>

      <SiteFooter tenant={tenant} />
    </div>
  );
}

export default function TenantBookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          Carregando agenda...
        </div>
      }
    >
      <TenantBookingContent />
    </Suspense>
  );
}
