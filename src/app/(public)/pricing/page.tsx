import type { Metadata } from "next";
import React from "react";
import { PricingSection } from "@/components/marketing/PricingSection";
import { FinalCtaSection } from "@/components/marketing/FinalCtaSection";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Straightforward retail pricing in USD for custom 30s, 45s, and 60s commercial video ads.",
};

export default function PricingPage() {
  return (
    <>
      <div className="bg-[#111317] pt-16">
        <PricingSection
          heading="Clear pricing per video."
          subheading="Select the runtime that matches your campaign. Every order is managed inside your private client workspace."
        />
      </div>

      <section className="border-t border-white/10 bg-[#090A0C] py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-[#F7F7F5]">
            Included with every video
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {[
              {
                title: "Dedicated Project Workspace",
                body: "Submit assets, share creative direction, review cuts, and download your final video in one place.",
              },
              {
                title: "Script & Creative Direction",
                body: "Bring your own script or ask our team to craft a clear hook, storyline, and call to action.",
              },
              {
                title: "Audio, Music & Pacing",
                body: "Balanced music selection, sound design, and voiceover options tailored to your brand tone.",
              },
              {
                title: "Format Flexibility",
                body: "Choose 9:16, 16:9, or 1:1, or request additional aspect ratios for review inside your brief.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/10 bg-[#111317] p-6"
              >
                <h3 className="text-base font-medium text-[#F7F7F5]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A5AC]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
