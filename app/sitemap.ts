import type { MetadataRoute } from "next";

// Sitemap mínimo (SPEC 34): solo las páginas públicas reales de hoy.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "/" }, { url: "/login" }];
}
