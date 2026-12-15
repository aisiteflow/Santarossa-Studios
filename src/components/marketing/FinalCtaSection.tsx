import React from "react";
import Image from "next/image";
import { CTA_BACKDROP_SRC } from "@/config/media";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/MotionPrimitives";

export function FinalCtaSection() {
  return (
    <section className="relative overflow-hidden border-t border-white/10 bg-[#090A0C] py-24 sm:py-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <Image
          src={CTA_BACKDROP_SRC}
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0C] via-[#090A0C]/75 to-[#090A0C]" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-4xl font-semibold tracking-[-0.03em] text-[#F7F7F5] sm:text-5xl lg:text-6xl">
            Let&apos;s create{" "}
            <span className="font-serif font-normal italic text-[#D6B98C]">
              something.
            </span>
          </h2>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Button
              href="/dashboard/new-project"
              prefetch={false}
              variant="primary-light"
              size="lg"
            >
              Start Your Project
            </Button>
            <Button href="/portfolio" variant="secondary-dark" size="lg">
              Explore Our Work
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
