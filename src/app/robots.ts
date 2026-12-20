import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://navalho.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/barbearia-prime", "/barbearia-prime/agendar"],
        disallow: ["/api/", "/master"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
