import type { Metadata } from "next";
import React, { Suspense } from "react";
import { PortfolioCatalog } from "@/components/marketing/PortfolioCatalog";
import { FinalCtaSection } from "@/components/marketing/FinalCtaSection";

export const metadata: Metadata = {
  title: "Selected Work & Portfolio",
  description:
    "Explore vertical 9:16 commercial concepts across real estate, automotive, beauty, restaurants, healthcare, and fitness.",
};

export default function PortfolioPage() {
  return (
    <>
      <section className="bg-[#090A0C] pt-32 pb-20 sm:pt-36">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
              Portfolio
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-[#F7F7F5] sm:text-5xl">
              Selected Work
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A5AC] sm:text-base">
              Cinematic concept advertisements built to demonstrate pacing, lighting, and vertical storytelling across industries.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-[9/16] animate-pulse rounded-2xl bg-[#17191D]"
                  />
                ))}
              </div>
            }
          >
            <PortfolioCatalog />
          </Suspense>
        </div>
      </section>
      <FinalCtaSection />
    </>
  );
}
