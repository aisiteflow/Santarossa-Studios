import React from "react";
import { Clapperboard, Download, Upload } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";

const STEPS = [
  {
    number: "Step 01",
    title: "Share your idea",
    description: "Upload your photos, videos, logo and creative direction.",
    icon: Upload,
  },
  {
    number: "Step 02",
    title: "We create",
    description: "Our creative team produces your custom video.",
    icon: Clapperboard,
  },
  {
    number: "Step 03",
    title: "Review and download",
    description: "Request changes or download your finished ad.",
    icon: Download,
  },
] as const;

export function HowItWorksSection() {
  return (
    <section className="border-t border-white/10 bg-[#111317] py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#F7F7F5] sm:text-4xl">
              From idea to video.
            </h2>
          </div>
        </Reveal>

        <div className="relative mt-14 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {/* Subtle desktop connector line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12%] right-[12%] top-6 hidden h-px bg-gradient-to-r from-white/5 via-[#D6B98C]/35 to-white/5 md:block"
          />

          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.number} delay={idx * 0.06}>
                <div className="relative flex flex-col rounded-2xl border border-white/10 bg-[#17191D] p-7">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#090A0C] text-[#D6B98C]">
                      <Icon className="h-4 w-4" strokeWidth={1.6} />
                    </span>
                    <span className="text-xs font-medium uppercase tracking-[0.18em] text-[#A1A5AC]">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-6 text-xl font-semibold tracking-tight text-[#F7F7F5]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#A1A5AC]">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
