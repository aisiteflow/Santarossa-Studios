import type { CreativeStyleOption, WizardCategory } from "@/types/platform";

export interface PortfolioItem {
  id: string;
  slug: string;
  title: string;
  clientLabel: string;
  category: string;
  categorySlug: string;
  industries: string[];
  durationSeconds: number;
  durationLabel: string;
  aspectRatio: "9:16";
  videoSrc: string;
  posterSrc: string;
  isConcept: boolean;
  creativeStyle: CreativeStyleOption;
  wizardCategory: WizardCategory;
  shortSummary: string;
}

export interface IndustryShowcaseItem {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  posterSrc: string;
  href: string;
}

export const HERO_SHOWREEL = {
  videoSrc: "/media/hero-showreel.mp4",
  posterSrc: "/posters/hero-showreel.jpg",
  durationLabel: "0:15",
  chapters: [
    { label: "Automotive", title: "Dubai Exotic Fleet" },
    { label: "Luxury Real Estate", title: "The Residence" },
    { label: "Restaurants", title: "Saffron Grill" },
    { label: "Dental & Healthcare", title: "LUMA Dental" },
    { label: "Beauty & E-Commerce", title: "GLOWE Serum" },
  ],
};

export const CTA_BACKDROP_SRC = "/posters/cta-backdrop.jpg";

export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: "work-real-estate",
    slug: "oceanview-residence",
    title: "The Residence — Oceanview Villa",
    clientLabel: "Concept Campaign",
    category: "Luxury Real Estate",
    categorySlug: "luxury-real-estate",
    industries: ["Real Estate", "Hospitality"],
    durationSeconds: 30,
    durationLabel: "0:30",
    aspectRatio: "9:16",
    videoSrc: "/videos/real-estate-sold-48h.mp4",
    posterSrc: "/posters/real-estate-sold-48h.jpg",
    isConcept: true,
    creativeStyle: "Luxury",
    wizardCategory: "Real Estate Walkthrough",
    shortSummary:
      "Architectural twilight walkthrough pairing warm interior pacing with coastal horizon frames.",
  },
  {
    id: "work-automotive",
    slug: "dubai-exotic-fleet",
    title: "Dubai Exotic Fleet — Supercar Launch",
    clientLabel: "Concept Campaign",
    category: "Automotive",
    categorySlug: "automotive",
    industries: ["Automotive"],
    durationSeconds: 45,
    durationLabel: "0:45",
    aspectRatio: "9:16",
    videoSrc: "/videos/Dubai-Rental.mp4",
    posterSrc: "/posters/dubai-rental.jpg",
    isConcept: true,
    creativeStyle: "Cinematic",
    wizardCategory: "Automotive Ad",
    shortSummary:
      "High-contrast automotive reel blending showroom presence, rolling motion, and twilight arrivals.",
  },
  {
    id: "work-beauty",
    slug: "glowe-serum-launch",
    title: "GLOWE Serum — Product & UGC Story",
    clientLabel: "Concept Campaign",
    category: "Beauty & E-Commerce",
    categorySlug: "beauty-ecommerce",
    industries: ["Beauty", "E-Commerce"],
    durationSeconds: 45,
    durationLabel: "0:45",
    aspectRatio: "9:16",
    videoSrc: "/videos/GLOWE-Serum.mp4",
    posterSrc: "/posters/glowe-serum.jpg",
    isConcept: true,
    creativeStyle: "UGC",
    wizardCategory: "AI UGC Video",
    shortSummary:
      "Tactile unboxing, skin-texture macro framing, and natural creator delivery built for paid social.",
  },
  {
    id: "work-restaurants",
    slug: "saffron-grill-motion",
    title: "Saffron Grill — Culinary Evening Reel",
    clientLabel: "Concept Campaign",
    category: "Restaurants",
    categorySlug: "restaurants",
    industries: ["Restaurants", "Hospitality"],
    durationSeconds: 44,
    durationLabel: "0:44",
    aspectRatio: "9:16",
    videoSrc: "/videos/Saffron-Grill-Motion.mp4",
    posterSrc: "/posters/saffron-grill-motion.jpg",
    isConcept: true,
    creativeStyle: "Energetic",
    wizardCategory: "Restaurant Ad",
    shortSummary:
      "Warm evening dining atmosphere, tableside plating motion, and crisp hook pacing.",
  },
  {
    id: "work-dental",
    slug: "luma-dental-reel",
    title: "LUMA Dental — Smile Transformation",
    clientLabel: "Concept Campaign",
    category: "Dental & Healthcare",
    categorySlug: "dental-healthcare",
    industries: ["Healthcare"],
    durationSeconds: 46,
    durationLabel: "0:46",
    aspectRatio: "9:16",
    videoSrc: "/videos/LUMA-Dental-Reel.mp4",
    posterSrc: "/posters/luma-dental-reel.jpg",
    isConcept: true,
    creativeStyle: "Modern",
    wizardCategory: "Business Promotion",
    shortSummary:
      "Reassuring before-and-after patient narrative paired with clean architectural clinic visuals.",
  },
  {
    id: "work-fitness",
    slug: "sky-birds-winter-camp",
    title: "Sky Birds — Athletic Movement Camp",
    clientLabel: "Concept Campaign",
    category: "Fitness & Lifestyle",
    categorySlug: "fitness-lifestyle",
    industries: ["Fitness"],
    durationSeconds: 45,
    durationLabel: "0:45",
    aspectRatio: "9:16",
    videoSrc: "/videos/sky-birds-winter-camp.mp4",
    posterSrc: "/posters/sky-birds-winter-camp.jpg",
    isConcept: true,
    creativeStyle: "Emotional",
    wizardCategory: "Business Promotion",
    shortSummary:
      "Kinetic training sequences balanced with human reaction moments and clear seasonal callout.",
  },
];

export const PORTFOLIO_CATEGORIES = [
  { label: "All Work", slug: "all" },
  { label: "Luxury Real Estate", slug: "luxury-real-estate" },
  { label: "Automotive", slug: "automotive" },
  { label: "Beauty & E-Commerce", slug: "beauty-ecommerce" },
  { label: "Restaurants", slug: "restaurants" },
  { label: "Dental & Healthcare", slug: "dental-healthcare" },
  { label: "Fitness & Lifestyle", slug: "fitness-lifestyle" },
] as const;

export const INDUSTRIES_SHOWCASE: IndustryShowcaseItem[] = [
  {
    id: "ind-real-estate",
    name: "Real Estate",
    slug: "luxury-real-estate",
    subtitle: "Architectural tours & listings",
    posterSrc: "/posters/real-estate-sold-48h.jpg",
    href: "/portfolio?category=luxury-real-estate",
  },
  {
    id: "ind-automotive",
    name: "Automotive",
    slug: "automotive",
    subtitle: "Dealerships, fleets & launches",
    posterSrc: "/posters/dubai-rental.jpg",
    href: "/portfolio?category=automotive",
  },
  {
    id: "ind-restaurants",
    name: "Restaurants",
    slug: "restaurants",
    subtitle: "Culinary atmosphere & reservations",
    posterSrc: "/posters/saffron-grill-motion.jpg",
    href: "/portfolio?category=restaurants",
  },
  {
    id: "ind-beauty",
    name: "Beauty",
    slug: "beauty-ecommerce",
    subtitle: "Skincare, cosmetics & rituals",
    posterSrc: "/posters/glowe-serum.jpg",
    href: "/portfolio?category=beauty-ecommerce",
  },
  {
    id: "ind-healthcare",
    name: "Healthcare",
    slug: "dental-healthcare",
    subtitle: "Clinics, dental & wellness",
    posterSrc: "/posters/luma-dental-reel.jpg",
    href: "/portfolio?category=dental-healthcare",
  },
  {
    id: "ind-ecommerce",
    name: "E-Commerce",
    slug: "beauty-ecommerce",
    subtitle: "Product commercials & UGC",
    posterSrc: "/posters/glowe-serum.jpg",
    href: "/portfolio?category=beauty-ecommerce",
  },
  {
    id: "ind-fitness",
    name: "Fitness",
    slug: "fitness-lifestyle",
    subtitle: "Studios, academies & training",
    posterSrc: "/posters/sky-birds-winter-camp.jpg",
    href: "/portfolio?category=fitness-lifestyle",
  },
  {
    id: "ind-hospitality",
    name: "Hospitality",
    slug: "hospitality",
    subtitle: "Hotels, lounges & resorts",
    posterSrc: "/posters/saffron-grill-motion.jpg",
    href: "/portfolio?industry=Hospitality",
  },
];
