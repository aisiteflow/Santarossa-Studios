import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { BRAND_CONFIG } from "@/config/brand";
import { ToastProvider } from "@/context/ToastContext";
import { StaffShortcutListener } from "@/components/layout/StaffShortcutListener";
import { ToastContainer } from "@/components/ui/ToastContainer";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  weight: "400",
  style: ["normal", "italic"],
});

export const viewport: Viewport = {
  themeColor: "#090A0C",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(BRAND_CONFIG.siteUrl),
  title: {
    default: "Santarossa Studios — Cinematic Video Advertising Agency",
    template: "%s | Santarossa Studios",
  },
  description: BRAND_CONFIG.description,
  openGraph: {
    title: "Santarossa Studios — Your vision. In motion.",
    description: BRAND_CONFIG.description,
    url: BRAND_CONFIG.siteUrl,
    siteName: BRAND_CONFIG.name,
    type: "website",
    images: [
      {
        url: "/posters/hero-showreel.jpg",
        width: 720,
        height: 1280,
        alt: "Santarossa Studios Video Showreel",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Santarossa Studios — Your vision. In motion.",
    description: BRAND_CONFIG.description,
    images: ["/posters/hero-showreel.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${manrope.variable} ${instrumentSerif.variable}`}>
      <body className="min-h-screen bg-[#090A0C] text-[#F7F7F5] antialiased">
        <ToastProvider>
          <StaffShortcutListener />
          {children}
          <ToastContainer />
        </ToastProvider>
        <Analytics />
      </body>
    </html>
  );
}
