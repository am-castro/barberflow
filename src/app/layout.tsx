import type { Metadata, Viewport } from "next";
import { Inter, Oswald } from "next/font/google";
import { SAAS_INFO } from "@/config/barbershop";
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

export const metadata: Metadata = {
  title: `${SAAS_INFO.name} | Sistema Completo de Agendamento e Gestão para Barbearias`,
  description: SAAS_INFO.tagline,
  keywords: [
    "sistema para barbearia",
    "agendamento barbearia",
    "gestão barbearia",
    "controle financeiro barbearia",
    "agenda whatsapp barbearia",
    "navalho",
  ],
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: SAAS_INFO.name,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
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
      </head>
      <body className="antialiased min-h-screen bg-[#0a0a0b] text-zinc-100 font-sans selection:bg-orange-500 selection:text-zinc-950">
        {children}
      </body>
    </html>
  );
}
