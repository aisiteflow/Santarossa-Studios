import React from "react";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function PublicFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#090A0C] text-[#F7F7F5]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-center">
          <div>
            <Link href="/" aria-label="Santarossa Studios">
              <BrandLogo tone="light" variant="full" />
            </Link>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#A1A5AC]">
              Cinematic video advertising crafted from your photos, products, and creative direction.
            </p>
          </div>

          <nav
            aria-label="Footer Navigation"
            className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm sm:flex sm:flex-wrap sm:items-center sm:gap-7"
          >
            <Link href="/portfolio" className="text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]">
              Portfolio
            </Link>
            <Link href="/pricing" className="text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]">
              Pricing
            </Link>
            <Link href="/how-it-works" className="text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]">
              How It Works
            </Link>
            <Link href="/contact" className="text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]">
              Contact
            </Link>
            <Link href="/login" className="text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]">
              Client Login
            </Link>
            <Link href="/privacy" className="text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-[#A1A5AC] transition-colors hover:text-[#F7F7F5]">
              Terms of Service
            </Link>
          </nav>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#A1A5AC] sm:flex-row sm:items-center">
          <p>© {BRAND_CONFIG.copyrightYear} {BRAND_CONFIG.name}.</p>
          <p className="text-[#A1A5AC]/80">
            Studio inquiries:{" "}
            <Link href="/contact" className="text-[#D6B98C] hover:underline">
              {BRAND_CONFIG.contactEmail}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
