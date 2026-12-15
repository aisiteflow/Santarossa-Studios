"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { DEFAULT_PRICING_PACKAGES } from "@/config/pricing";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/MotionPrimitives";

export function PricingSection({
  heading = "Simple, transparent pricing.",
  subheading = "Every video includes custom creative direction, editing, and sound design.",
}: {
  heading?: string;
  subheading?: string;
}) {
  const pricing = DEFAULT_PRICING_PACKAGES;

  return (
    <section
      id="pricing"
      className="border-t border-white/10 bg-[#111317] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
              Pricing
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#F7F7F5] sm:text-4xl">
              {heading}
            </h2>
            <p className="mt-3 text-sm text-[#A1A5AC] sm:text-base">{subheading}</p>
          </div>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3 lg:gap-8">
          {pricing.map((pkg, idx) => {
            const featured = pkg.recommended;
            return (
              <Reveal key={pkg.id} delay={idx * 0.05} className="flex">
                <div
                  className={`relative flex w-full flex-col justify-between rounded-2xl border p-7 sm:p-8 transition-colors ${
                    featured
                      ? "border-[#D6B98C]/45 bg-[#17191D] shadow-[0_24px_70px_rgba(0,0,0,0.45)] md:-my-2"
                      : "border-white/10 bg-[#14161A]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A1A5AC]">
                        {pkg.tierName}
                      </span>
                      {featured && pkg.recommendedLabel && (
                        <span className="rounded-full border border-[#D6B98C]/45 bg-[#D6B98C]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D6B98C]">
                          {pkg.recommendedLabel}
                        </span>
                      )}
                    </div>

                    <p className="mt-4 text-sm font-medium text-[#F7F7F5]">
                      {pkg.durationLabel}
                    </p>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-4xl font-semibold tracking-tight text-[#F7F7F5] sm:text-[44px]">
                        ${pkg.priceUsd}
                      </span>
                      <span className="text-xs text-[#A1A5AC]">USD</span>
                    </div>
                    <p className="mt-2 text-sm text-[#A1A5AC]">{pkg.tagline}</p>

                    <ul className="mt-7 space-y-3 border-t border-white/10 pt-6">
                      {pkg.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-sm text-[#F7F7F5]/90"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D6B98C]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8">
                    <Button
                      href={`/dashboard/new-project?package=${pkg.id}`}
                      prefetch={false}
                      variant={featured ? "primary-light" : "secondary-dark"}
                      size="lg"
                      fullWidth
                    >
                      {pkg.ctaLabel}
                    </Button>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-center justify-center gap-3 text-center sm:flex-row">
          <span className="text-sm text-[#A1A5AC]">Need videos every month?</span>
          <Link
            href="/contact?topic=monthly"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7F7F5] transition-colors hover:text-[#D6B98C]"
          >
            <span>Discuss a Monthly Plan</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
