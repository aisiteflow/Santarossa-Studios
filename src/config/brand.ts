export const BRAND_CONFIG = {
  name: "Santarossa Studios",
  shortName: "Santarossa",
  wordmarkTop: "SANTAROSSA",
  wordmarkBottom: "STUDIOS",
  tagline: "Your vision. In motion.",
  description:
    "Santarossa Studios is a luxury AI-powered video advertising agency creating cinematic commercials from your photos, products, and creative direction.",
  // Configurable domain — automatically resolves Vercel production/preview URL when deployed
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://santarossastudios.example"),
  // Configurable contact address — placeholder until official inbox is connected
  contactEmail: "hello@santarossastudios.example",
  contactEmailNote: "Configurable studio inbox placeholder",
  copyrightYear: 2026,
  features: {
    demoMode: process.env.NEXT_PUBLIC_DEMO_MODE !== "false",
    freeOfferEnabled: false,
  },
  publicNav: [
    { label: "Work", href: "/portfolio" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "Pricing", href: "/pricing" },
  ],
} as const;
