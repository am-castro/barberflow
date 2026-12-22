import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Oswald } from "next/font/google";
import { ReferralTracker } from "@/components/ReferralTracker";
import { DEVELOPER_INFO, SAAS_INFO } from "@/config/barbershop";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const SITE_URL = "https://navalhete.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SAAS_INFO.name} | Sistema de Agendamento e Gestão para Barbearias`,
    template: `%s | ${SAAS_INFO.name}`,
  },
  description:
    "Sistema completo para barbearias: agendamento online em 20 segundos sem login, controle financeiro com taxas de maquininha e Pix, relatório por barbeiro, ranking de clientes fiéis e resgate de clientes inativos.",
  keywords: [
    "sistema para barbearia",
    "agendamento online barbearia",
    "aplicativo para barbearia",
    "gestão financeira barbearia",
    "agenda barbearia whatsapp",
    "controle de caixa barbearia",
    "programa para barbearia",
    "fidelidade barbearia",
    "relatório barbeiros",
    "navalhete",
  ],
  authors: [{ name: DEVELOPER_INFO.name, url: DEVELOPER_INFO.linkedinUrl }],
  creator: DEVELOPER_INFO.name,
  publisher: SAAS_INFO.name,
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: SITE_URL,
    siteName: SAAS_INFO.name,
    title: `${SAAS_INFO.name} — Agenda Lotada e Caixa no Controle para sua Barbearia`,
    description:
      "Transforme seu celular em uma recepção 24h: agendamento rápido, lucro líquido real descontando taxas, relatórios por barbeiro e clientes voltando todo mês.",
    images: [
      {
        url: "/logo-navalhete.jpg",
        width: 1024,
        height: 1024,
        alt: "Navalhete — Sistema para Barbearias",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SAAS_INFO.name} | Sistema Completo para Barbearias`,
    description:
      "Agenda lotada, lucro líquido real descontando taxas e clientes fiéis voltando sempre.",
    images: ["/logo-navalhete.jpg"],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: SAAS_INFO.name,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SAAS_INFO.name,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web, iOS, Android",
  url: SITE_URL,
  image: `${SITE_URL}/logo-navalhete.jpg`,
  description:
    "Sistema completo de agendamento online, controle financeiro com taxas, relatórios por barbeiro e fidelização de clientes para barbearias.",
  offers: {
    "@type": "AggregateOffer",
    priceCurrency: "BRL",
    lowPrice: "29",
    highPrice: "89",
    offerCount: "3",
  },
  author: {
    "@type": "Person",
    name: DEVELOPER_INFO.name,
    url: DEVELOPER_INFO.linkedinUrl,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${inter.variable} ${oswald.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('navalho_theme');if(t==='light'){document.documentElement.setAttribute('data-theme','light');document.documentElement.style.colorScheme='light';}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
      </head>
      <body className="antialiased min-h-screen bg-[#0a0a0b] text-zinc-100 font-sans selection:bg-orange-500 selection:text-zinc-950">
        <Suspense fallback={null}>
          <ReferralTracker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
