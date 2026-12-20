import type { MetadataRoute } from "next";
import { SAAS_INFO } from "@/config/barbershop";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SAAS_INFO.name} — Gestão para Barbearias`,
    short_name: SAAS_INFO.name,
    description: SAAS_INFO.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0b",
    theme_color: "#f97316",
    lang: "pt-BR",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
