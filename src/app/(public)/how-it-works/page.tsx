import type { Metadata } from "next";
import React from "react";
import { HowItWorksSection } from "@/components/marketing/HowItWorksSection";
import { FinalCtaSection } from "@/components/marketing/FinalCtaSection";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "How Santarossa Studios turns your photos, products, and creative direction into finished video advertisements.",
};

export default function HowItWorksPage() {
  return (
    <>
      <section className="bg-[#090A0C] pt-32 pb-16 sm:pt-36">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
            Process
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] text-[#F7F7F5] sm:text-5xl">
            Managed production, without back-and-forth messaging.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#A1A5AC]">
            Share your vision in minutes. Our production team handles creative direction, assembly, audio, and revisions while you track every stage in your workspace.
          </p>
          <div className="mt-8">
            <Button href="/dashboard/new-project" variant="primary-light" size="lg">
              Start a Project
            </Button>
          </div>
        </div>
      </section>

      <HowItWorksSection />

      <section className="border-t border-white/10 bg-[#090A0C] py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-[#F7F7F5]">
            Everything stays inside your project
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                label: "01",
                title: "Simple asset handoff",
                body: "Drop photos, product shots, logos, voice recordings, or reference links directly in your brief — or start with just an idea.",
              },
              {
                label: "02",
                title: "Clear status timeline",
                body: "See when your order moves from Creative Preparation to In Production and Ready for Review.",
              },
              {
                label: "03",
                title: "Timestamped feedback",
                body: "Leave exact frame-by-frame notes on your preview video, compare versions, and download your approved file.",
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-white/10 bg-[#111317] p-6"
              >
                <span className="text-xs font-medium tracking-[0.18em] text-[#D6B98C]">
                  {card.label}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-[#F7F7F5]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A5AC]">
                  {card.body}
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
