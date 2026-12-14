import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = BRAND_CONFIG.siteUrl;
  const routes = ["", "/portfolio", "/pricing", "/how-it-works", "/contact"];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date("2026-12-14"),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.8,
  }));
}
