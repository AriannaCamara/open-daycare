import type { MetadataRoute } from "next";

// Rastreo: permitido en lo público, denegado en las rutas autenticadas
// (SPEC 34). /login queda indexable y en el sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/staff",
          "/family",
          "/account",
          "/posts",
          "/activate-account",
          "/reset-password",
        ],
      },
    ],
    sitemap: "/sitemap.xml",
  };
}
