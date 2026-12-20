"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Scissors,
  ShieldCheck,
} from "lucide-react";
import type { TenantPublicInfo } from "@/components/AppShell";
import { GallerySection } from "@/components/GallerySection";
import {
  LiveStatusPill,
  OpeningHoursGrid,
} from "@/components/LandingHoursStatus";
import { LandingServicesSection } from "@/components/LandingServicesSection";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";

function TenantLandingContent() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug ?? "");

  const [tenant, setTenant] = useState<TenantPublicInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setErrorMsg("");

    fetch(`/api/t/${encodeURIComponent(slug)}/info`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Barbearia não encontrada.");
        }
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2.5">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
        Carregando barbearia...
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] p-4">
        <div className="max-w-md w-full rounded-3xl border border-zinc-800 bg-zinc-950 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl uppercase text-white">
            Barbearia Indisponível
          </h1>
          <p className="text-sm text-zinc-400">
            {errorMsg || "Não encontramos nenhuma barbearia ativa neste endereço."}
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href="/"
              className="rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition"
            >
              Ir para Navalho
            </Link>
            <Link
              href="/barbearia-prime"
              className="rounded-xl border border-zinc-700 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:border-orange-500/50 transition"
            >
              Ver Demo
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-[#0a0a0b] text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href={`/${tenant.slug}#inicio`} className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-orange-500/35 bg-zinc-900 flex items-center justify-center shrink-0">
              {tenant.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenant.logoUrl}
                  alt={tenant.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Scissors className="w-5 h-5 text-orange-400" />
              )}
            </div>
            <span className="font-display text-lg uppercase tracking-wider text-white truncate">
              {tenant.name}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <a href="#servicos" className="hover:text-white transition">
              Serviços
            </a>
            <a href="#galeria" className="hover:text-white transition">
              Galeria
            </a>
            <a href="#horarios" className="hover:text-white transition">
              Horários
            </a>
            <Link
              href={`/${tenant.slug}/agendar?tab=meus-agendamentos`}
              className="hover:text-white transition"
            >
              Meus Agendamentos
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href={`/${tenant.slug}/admin`}
              title="Painel da Barbearia"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-400 hover:border-orange-500/50 hover:text-white transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
              Admin
            </Link>
            <Link
              href={`/${tenant.slug}/agendar`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-lg shadow-orange-950/40"
            >
              Agendar
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-zinc-800/70">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(249,115,22,0.16),_transparent_60%)] pointer-events-none" />
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 relative">
            <div className="flex flex-col lg:flex-row items-center gap-10">
              <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl overflow-hidden border-2 border-orange-500/40 bg-zinc-950 flex items-center justify-center shadow-2xl shadow-orange-950/40 shrink-0">
                {tenant.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={tenant.logoUrl}
                    alt={`Logo ${tenant.name}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Scissors className="w-16 h-16 text-orange-400" />
                )}
              </div>

              <div className="flex-1 text-center lg:text-left space-y-4">
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                  <LiveStatusPill slug={tenant.slug} />
                  {tenant.addressShort && (
                    <a
                      href={tenant.mapsUrl || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs text-zinc-300 border border-zinc-800 bg-zinc-900/80 hover:border-orange-500/40 hover:text-orange-300 transition"
                    >
                      <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span className="truncate max-w-[260px]">
                        {tenant.addressShort}
                      </span>
                    </a>
                  )}
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl uppercase tracking-wide text-white leading-[1.05]">
                  {tenant.name}
                </h1>

                <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  {tenant.mission}
                </p>

                {tenant.tagline && (
                  <p className="text-xs font-semibold uppercase tracking-widest text-orange-400">
                    {tenant.tagline}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                  <Link
                    href={`/${tenant.slug}/agendar`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition shadow-xl shadow-orange-950/40"
                  >
                    <CalendarPlus className="w-4 h-4" />
                    Agendar Horário
                  </Link>
                  <Link
                    href={`/${tenant.slug}/agendar?tab=meus-agendamentos`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/90 px-6 py-3.5 text-sm font-bold text-zinc-100 hover:border-orange-500/60 hover:text-orange-300 transition"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    Meus Agendamentos
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Seções */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-16">
          <LandingServicesSection slug={tenant.slug} />

          <GallerySection slug={tenant.slug} barbershopName={tenant.name} />

          {/* Horários e Localização */}
          <section id="horarios" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-zinc-800/90 bg-zinc-950/80 p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/25 text-orange-400 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-2xl uppercase tracking-wide text-white">
                    Horário de Funcionamento
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Confira os dias e horários disponíveis
                  </p>
                </div>
              </div>
              <OpeningHoursGrid slug={tenant.slug} />
            </div>

            <div className="rounded-3xl border border-zinc-800/90 bg-zinc-950/80 p-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/25 text-orange-400 flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-2xl uppercase tracking-wide text-white">
                      Onde Estamos
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Fácil acesso e ambiente exclusivo
                    </p>
                  </div>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed">
                  {tenant.address || tenant.addressShort || "Endereço disponível mediante agendamento."}
                </p>

                {tenant.mapsUrl && (
                  <a
                    href={tenant.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-xs font-bold text-zinc-100 hover:border-orange-500/60 hover:text-orange-300 transition"
                  >
                    <MapPin className="w-4 h-4 text-orange-400" />
                    Abrir no Google Maps
                    <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                  </a>
                )}
              </div>

              <div className="rounded-2xl border border-orange-500/25 bg-orange-500/10 p-5 space-y-3">
                <p className="text-sm font-bold text-white">
                  Pronto para renovar o visual?
                </p>
                <p className="text-xs text-zinc-300">
                  Escolha o serviço, data e horário em menos de 30 segundos — sem precisar criar conta.
                </p>
                <Link
                  href={`/${tenant.slug}/agendar`}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-zinc-950 hover:bg-orange-400 transition"
                >
                  Agendar Agora
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter tenant={tenant} />
    </div>
  );
}

export default function TenantLandingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0b] text-zinc-400 gap-2.5">
          <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          Carregando barbearia...
        </div>
      }
    >
      <TenantLandingContent />
    </Suspense>
  );
}
