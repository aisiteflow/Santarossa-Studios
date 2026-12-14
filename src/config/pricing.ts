import type { PricingPackage } from "@/types/platform";

export const DEFAULT_PRICING_PACKAGES: PricingPackage[] = [
  {
    id: "30s",
    tierName: "Essential",
    durationSeconds: 30,
    durationLabel: "30 Seconds",
    priceUsd: 90,
    tagline: "Short, focused video ads.",
    recommended: false,
    ctaLabel: "Choose 30 Seconds",
    features: [
      "Custom creative direction",
      "Professional editing",
      "Music and sound design",
      "Social-ready export",
    ],
  },
  {
    id: "45s",
    tierName: "Signature",
    durationSeconds: 45,
    durationLabel: "45 Seconds",
    priceUsd: 109,
    tagline: "Balanced pacing for brand storytelling.",
    recommended: true,
    recommendedLabel: "Recommended",
    ctaLabel: "Choose 45 Seconds",
    features: [
      "Cinematic storytelling",
      "Custom creative direction",
      "Professional editing",
      "Music and sound design",
      "Social-ready export",
    ],
  },
  {
    id: "60s",
    tierName: "Cinematic",
    durationSeconds: 60,
    durationLabel: "60 Seconds",
    priceUsd: 139,
    tagline: "Full-length hero narrative campaigns.",
    recommended: false,
    ctaLabel: "Choose 60 Seconds",
    features: [
      "Extended storytelling",
      "Custom creative direction",
      "Cinematic editing",
      "Music and sound design",
      "Social-ready export",
    ],
  },
];

export function getPackagePrice(
  packages: PricingPackage[],
  id: PricingPackage["id"]
): number {
  return packages.find((p) => p.id === id)?.priceUsd ?? 109;
}
