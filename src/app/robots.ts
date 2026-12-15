import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/portfolio", "/pricing", "/how-it-works", "/contact"],
        disallow: [
          "/dashboard",
          "/admin",
          "/producer",
          "/worker",
          "/studio",
          "/login",
          "/signup",
          "/forgot-password",
          "/reset-password",
          "/auth",
        ],
      },
    ],
    sitemap: `${BRAND_CONFIG.siteUrl}/sitemap.xml`,
  };
}
