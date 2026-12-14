import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { INDUSTRIES_SHOWCASE } from "@/config/media";
import { Reveal } from "@/components/ui/MotionPrimitives";

export function IndustriesSection() {
  return (
    <section className="border-t border-white/10 bg-[#090A0C] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#D6B98C]">
                Industries
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.025em] text-[#F7F7F5] sm:text-4xl">
                Built for brands that sell on visual trust.
              </h2>
            </div>
            <Link
              href="/portfolio"
              className="text-xs font-medium text-[#A1A5AC] hover:text-[#F7F7F5]"
            >
              Browse portfolio by industry →
            </Link>
          </div>
        </Reveal>

        {/* Horizontal editorial strip on mobile/tablet, refined 4-col compact editorial cards on wide screens */}
        <div className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0">
          {INDUSTRIES_SHOWCASE.map((industry) => (
            <Link
              key={industry.id}
              href={industry.href}
              className="group relative flex h-56 w-56 shrink-0 snap-start flex-col justify-end overflow-hidden rounded-2xl border border-white/10 bg-[#17191D] p-5 transition-colors hover:border-[#D6B98C]/45 lg:h-64 lg:w-auto"
            >
              <img
                src={industry.posterSrc}
                alt={industry.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-50 transition-transform duration-500 ease-out group-hover:scale-105 group-hover:opacity-65"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/55 to-transparent" />
              <div className="relative z-10 flex items-end justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[#F7F7F5]">
                    {industry.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#A1A5AC]">{industry.subtitle}</p>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#090A0C]/70 text-[#F7F7F5] transition-colors group-hover:border-[#D6B98C] group-hover:text-[#D6B98C]">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
