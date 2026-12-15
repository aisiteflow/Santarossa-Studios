"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PORTFOLIO_ITEMS, type PortfolioItem } from "@/config/media";
import { PortfolioCard } from "@/components/media/PortfolioCard";
import { Reveal } from "@/components/ui/MotionPrimitives";

const VideoViewerModal = dynamic(
  () =>
    import("@/components/media/VideoViewerModal").then(
      (m) => m.VideoViewerModal
    ),
  { ssr: false }
);

export function SelectedWorkSection() {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<PortfolioItem | null>(null);

  return (
    <section
      id="selected-work"
      className="border-t border-white/10 bg-[#090A0C] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.025em] text-[#F7F7F5] sm:text-4xl">
                Selected Work
              </h2>
              <p className="mt-2 text-sm text-[#A1A5AC] sm:text-base">
                Ideas brought to life.
              </p>
            </div>
            <p className="text-xs text-[#A1A5AC]">
              Concept campaigns produced to showcase category craft.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-6 md:grid-cols-3">
          {PORTFOLIO_ITEMS.map((item) => (
            <PortfolioCard
              key={item.id}
              item={item}
              isPlayingPreview={previewId === item.id && !activeItem}
              onRequestPreview={setPreviewId}
              onOpen={(selected) => {
                setPreviewId(null);
                setActiveItem(selected);
              }}
            />
          ))}
        </div>

        <div className="mt-12 flex justify-center sm:justify-end">
          <Link
            href="/portfolio"
            className="group inline-flex items-center gap-2 text-sm font-medium text-[#F7F7F5] transition-colors hover:text-[#D6B98C]"
          >
            <span>View All Work</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {activeItem && (
        <VideoViewerModal
          items={PORTFOLIO_ITEMS}
          activeItem={activeItem}
          onClose={() => setActiveItem(null)}
          onSelect={setActiveItem}
        />
      )}
    </section>
  );
}
