"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Clock,
  Crown,
  ExternalLink,
  Eye,
  Flame,
  Loader2,
  MapPin,
  Scissors,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  getTemplateById,
  isValidTemplateId,
  type LandingTemplateId,
} from "@/config/templates";
import type { TenantPublicInfo } from "@/components/AppShell";
import { GallerySection } from "@/components/GallerySection";
import {
  LiveStatusPill,
  OpeningHoursGrid,
} from "@/components/LandingHoursStatus";
import { LandingProductsSection } from "@/components/LandingProductsSection";
import { LandingServicesSection } from "@/components/LandingServicesSection";
import { SiteFooter } from "@/components/SiteFooter";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  applyTenantAccentColor,
  DEFAULT_ACCENT_COLOR,
  resetTenantAccentColor,
} from "@/lib/accent-theme";

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return `rgba(249,115,22,${alpha})`;
  const n = parseInt(clean.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function TenantLandingContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = String(params?.slug ?? "");

  const rawPreviewTpl = searchParams.get("previewTemplate") ?? "";
  const previewTemplateId: LandingTemplateId | null = isValidTemplateId(
    rawPreviewTpl
  )
    ? (rawPreviewTpl as LandingTemplateId)
    : null;
  const rawPreviewAccent = (searchParams.get("accent") ?? "").trim();
  const previewAccent = /^#[0-9A-Fa-f]{6}$/.test(rawPreviewAccent)
    ? rawPreviewAccent.toUpperCase()
    : null;

  const [tenant, setTenant] = useState<TenantPublicInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [isInactive, setIsInactive] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setErrorMsg("");
    setIsInactive(false);

    fetch(`/api/t/${encodeURIComponent(slug)}/info`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 403 || data?.inactive) {
            if (active) setIsInactive(true);
          }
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

  const effectiveAccent = (
    previewAccent ||
    tenant?.accentColor ||
    DEFAULT_ACCENT_COLOR
  ).toUpperCase();

  useEffect(() => {
    if (tenant) {
      applyTenantAccentColor(effectiveAccent);
    }
    return () => {
      resetTenantAccentColor();
    };
  }, [tenant, effectiveAccent]);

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
        <div className="max-w-md w-full rounded-3xl border border-zinc-800 bg-zinc-950 p-8 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl uppercase tracking-wide text-white">
            {isInactive
              ? "Site Temporariamente Indisponível"
              : "Barbearia Não Encontrada"}
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {isInactive
              ? "Este estabelecimento está temporariamente inativo no momento. O responsável já foi notificado para regularizar o acesso."
              : errorMsg || "Não encontramos nenhuma barbearia ativa neste endereço."}
          </p>
        </div>
      </div>
    );
  }

  const tpl = previewTemplateId ?? tenant.activeTemplateId ?? "classic-dark";
  const previewTemplateMeta = previewTemplateId
    ? getTemplateById(previewTemplateId)
    : null;
  const hasCustomAccent = effectiveAccent !== DEFAULT_ACCENT_COLOR;

  const isUrban = tpl === "urban-street";
  const isRoyal = tpl === "royal-gold";
  const isMinimal = tpl === "minimal-studio";

  const accentBtnClass = hasCustomAccent
    ? "bg-orange-500 text-zinc-950 hover:bg-orange-400 shadow-orange-950/40"
    : isUrban
      ? "bg-cyan-400 text-zinc-950 hover:bg-cyan-300 shadow-cyan-950/50"
      : isRoyal
        ? "bg-[#d4af37] text-zinc-950 hover:bg-[#e3c356] shadow-amber-950/50"
        : isMinimal
          ? "bg-rose-600 text-white hover:bg-rose-500 shadow-rose-950/40"
          : "bg-orange-500 text-zinc-950 hover:bg-orange-400 shadow-orange-950/40";

  const accentBorderClass = hasCustomAccent
    ? "border-orange-500/45"
    : isUrban
      ? "border-cyan-400/45"
      : isRoyal
        ? "border-[#d4af37]/50"
        : isMinimal
          ? "border-rose-500/45"
          : "border-orange-500/40";

  const accentTextClass = hasCustomAccent
    ? "text-orange-400"
    : isUrban
      ? "text-cyan-400"
      : isRoyal
        ? "text-[#d4af37]"
        : isMinimal
          ? "text-rose-400"
          : "text-orange-400";

  const heroGlowStyle = hasCustomAccent
    ? `radial-gradient(ellipse at top, ${hexToRgba(effectiveAccent, 0.22)}, transparent 60%)`
    : isUrban
      ? "radial-gradient(ellipse at top right, rgba(6,182,212,0.22), transparent 55%), radial-gradient(ellipse at bottom left, rgba(249,115,22,0.16), transparent 55%)"
      : isRoyal
        ? "radial-gradient(ellipse at top center, rgba(212,175,55,0.22), transparent 60%)"
        : isMinimal
          ? "radial-gradient(ellipse at top left, rgba(225,29,72,0.16), transparent 55%)"
          : "radial-gradient(ellipse at top, rgba(249,115,22,0.16), transparent 60%)";

  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-[#0a0a0b] text-zinc-100">
      {/* Faixa de Pré-visualização de Template */}
      {previewTemplateMeta && (
        <div className="bg-orange-500 text-zinc-950">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5">
              <Eye className="w-4 h-4 shrink-0" />
              Pré-visualização do Template: {previewTemplateMeta.name} (dados de exemplo)
            </span>
            <span className="text-[11px] font-bold opacity-85">
              {previewTemplateMeta.priceCents === 0
                ? "Template Gratuito"
                : `Valor único: R$ ${(previewTemplateMeta.priceCents / 100)
                    .toFixed(2)
                    .replace(".", ",")}`}
            </span>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href={`/${tenant.slug}#inicio`} className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-xl overflow-hidden border ${accentBorderClass} bg-zinc-900 flex items-center justify-center shrink-0`}>
              {tenant.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenant.logoUrl}
                  alt={tenant.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Scissors className={`w-5 h-5 ${accentTextClass}`} />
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
            <a href="#produtos" className="hover:text-white transition">
              Produtos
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
              <ShieldCheck className={`w-3.5 h-3.5 ${accentTextClass}`} />
              Admin
            </Link>
            <Link
              href={`/${tenant.slug}/agendar`}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider transition shadow-lg ${accentBtnClass}`}
            >
              Agendar
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Barra de atalhos rápidos no Mobile */}
        <nav className="md:hidden border-t border-zinc-800/70 bg-zinc-950/90 px-4 py-2 overflow-x-auto">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400 whitespace-nowrap">
            <a
              href="#servicos"
              className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:text-white transition"
            >
              Serviços
            </a>
            <a
              href="#produtos"
              className={`px-2.5 py-1 rounded-lg bg-zinc-900 border ${accentBorderClass} ${accentTextClass} transition`}
            >
              Produtos
            </a>
            <a
              href="#galeria"
              className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:text-white transition"
            >
              Galeria
            </a>
            <a
              href="#horarios"
              className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:text-white transition"
            >
              Horários
            </a>
            <Link
              href={`/${tenant.slug}/agendar?tab=meus-agendamentos`}
              className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:text-white transition"
            >
              Meus Horários
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* HERO ADAPTADA POR TEMPLATE */}
        <section className="relative overflow-hidden border-b border-zinc-800/70">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ backgroundImage: heroGlowStyle }}
          />

          {isRoyal ? (
            /* TEMPLATE ROYAL GENTLEMAN GOLD — Hero Centralizada VIP */
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative text-center space-y-6 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#d4af37]/45 bg-[#d4af37]/10 text-[#d4af37] text-xs font-bold uppercase tracking-[0.22em]">
                <Crown className="w-3.5 h-3.5" />
                Experiência VIP Exclusiva
              </div>

              <div className="mx-auto w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1.5 border-2 border-[#d4af37]/60 bg-zinc-950 shadow-2xl shadow-amber-950/50">
                <div className="w-full h-full rounded-full overflow-hidden border border-[#d4af37]/30 bg-zinc-900 flex items-center justify-center">
                  {tenant.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tenant.logoUrl}
                      alt={`Logo ${tenant.name}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Scissors className="w-16 h-16 text-[#d4af37]" />
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <h1 className="font-display text-4xl sm:text-6xl uppercase tracking-[0.12em] text-white leading-tight">
                  {tenant.name}
                </h1>
                <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-[#d4af37] to-transparent mx-auto" />
                <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
                  {tenant.mission}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <LiveStatusPill slug={tenant.slug} />
                {tenant.addressShort && (
                  <a
                    href={tenant.mapsUrl || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs text-zinc-300 border border-[#d4af37]/30 bg-zinc-900/80 hover:border-[#d4af37] transition"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                    <span className="truncate max-w-[260px]">{tenant.addressShort}</span>
                  </a>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  href={`/${tenant.slug}/agendar`}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 text-sm font-extrabold uppercase tracking-wider transition shadow-xl ${accentBtnClass}`}
                >
                  <CalendarPlus className="w-4 h-4" />
                  Reservar Horário VIP
                </Link>
                <Link
                  href={`/${tenant.slug}/agendar?tab=meus-agendamentos`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[#d4af37]/40 bg-zinc-900/80 px-7 py-4 text-sm font-bold text-zinc-100 hover:border-[#d4af37] transition"
                >
                  <CalendarCheck className="w-4 h-4 text-[#d4af37]" />
                  Meus Agendamentos
                </Link>
              </div>
            </div>
          ) : isUrban ? (
            /* TEMPLATE URBAN STREET NEON — Banner Street Ousado */
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 relative animate-fade-in-up">
              <div className="rounded-3xl border border-cyan-500/35 bg-zinc-950/90 p-6 sm:p-10 shadow-2xl shadow-cyan-950/40 flex flex-col lg:flex-row items-center gap-8">
                <div className="flex-1 text-center lg:text-left space-y-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[11px] font-extrabold uppercase tracking-widest">
                    <Flame className="w-3.5 h-3.5" />
                    Street Style • Agenda Online 24h
                  </div>
                  <h1 className="font-display text-4xl sm:text-6xl uppercase tracking-tight text-white leading-[0.98]">
                    {tenant.name}
                  </h1>
                  <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                    {tenant.mission}
                  </p>
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                    <LiveStatusPill slug={tenant.slug} />
                    {tenant.addressShort && (
                      <a
                        href={tenant.mapsUrl || "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs text-zinc-300 border border-zinc-800 bg-zinc-900/80 hover:border-cyan-400/50 transition"
                      >
                        <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="truncate max-w-[260px]">{tenant.addressShort}</span>
                      </a>
                    )}
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                    <Link
                      href={`/${tenant.slug}/agendar`}
                      className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider transition shadow-xl ${accentBtnClass}`}
                    >
                      <CalendarPlus className="w-4 h-4" />
                      Agendar Agora
                    </Link>
                    <Link
                      href={`/${tenant.slug}/agendar?tab=meus-agendamentos`}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-500/35 bg-zinc-900 px-6 py-3.5 text-sm font-bold text-zinc-100 hover:border-cyan-400 transition"
                    >
                      <CalendarCheck className="w-4 h-4 text-cyan-400" />
                      Meus Agendamentos
                    </Link>
                  </div>
                </div>

                <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden border-2 border-cyan-400/50 bg-zinc-900 flex items-center justify-center shadow-2xl shadow-cyan-950/60 shrink-0 rotate-1 hover:rotate-0 transition">
                  {tenant.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={tenant.logoUrl}
                      alt={`Logo ${tenant.name}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Scissors className="w-16 h-16 text-cyan-400" />
                  )}
                </div>
              </div>
            </div>
          ) : isMinimal ? (
            /* TEMPLATE MINIMAL STUDIO CLEAN — Editorial Assimétrico */
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative animate-fade-in-up">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-8 space-y-5 text-center lg:text-left">
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-rose-500/15 text-rose-400 border border-rose-500/30">
                      <Sparkles className="w-3 h-3" />
                      Studio Editorial
                    </span>
                    <LiveStatusPill slug={tenant.slug} />
                  </div>
                  <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl uppercase tracking-tight text-white leading-[0.95]">
                    {tenant.name}
                  </h1>
                  <p className="text-base text-zinc-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                    {tenant.mission}
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                    <Link
                      href={`/${tenant.slug}/agendar`}
                      className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-extrabold uppercase tracking-wider transition shadow-xl ${accentBtnClass}`}
                    >
                      <CalendarPlus className="w-4 h-4" />
                      Agendar Horário
                    </Link>
                    <Link
                      href={`/${tenant.slug}/agendar?tab=meus-agendamentos`}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/90 px-6 py-3.5 text-sm font-bold text-zinc-100 hover:border-rose-500/60 transition"
                    >
                      <CalendarCheck className="w-4 h-4" />
                      Meus Agendamentos
                    </Link>
                  </div>
                </div>
                <div className="lg:col-span-4 flex justify-center">
                  <div className="w-48 h-48 sm:w-56 sm:h-56 rounded-[2rem] overflow-hidden border border-rose-500/40 bg-zinc-950 flex items-center justify-center shadow-2xl">
                    {tenant.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tenant.logoUrl}
                        alt={`Logo ${tenant.name}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Scissors className="w-16 h-16 text-rose-400" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* TEMPLATE CLÁSSICO NAVALHA (Padrão) */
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
          )}
        </section>

        {/* Seções */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-16">
          <LandingServicesSection slug={tenant.slug} />

          <LandingProductsSection
            slug={tenant.slug}
            barbershopName={tenant.name}
          />

          <GallerySection slug={tenant.slug} barbershopName={tenant.name} />

          {/* Horários e Localização */}
          <section id="horarios" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-zinc-800/90 bg-zinc-950/80 p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-xl bg-zinc-900 border ${accentBorderClass} ${accentTextClass} flex items-center justify-center`}>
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
                  <div className={`w-10 h-10 rounded-xl bg-zinc-900 border ${accentBorderClass} ${accentTextClass} flex items-center justify-center`}>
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
                    <MapPin className={`w-4 h-4 ${accentTextClass}`} />
                    Abrir no Google Maps
                    <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                  </a>
                )}
              </div>

              <div className={`rounded-2xl border ${accentBorderClass} bg-zinc-900/60 p-5 space-y-3`}>
                <p className="text-sm font-bold text-white">
                  Pronto para renovar o visual?
                </p>
                <p className="text-xs text-zinc-300">
                  Escolha o serviço, data e horário em menos de 30 segundos — sem precisar criar conta.
                </p>
                <Link
                  href={`/${tenant.slug}/agendar`}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider transition ${accentBtnClass}`}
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
