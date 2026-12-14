"use client";

import React, { useEffect, useRef } from "react";
import { Play } from "lucide-react";
import type { PortfolioItem } from "@/config/media";

interface PortfolioCardProps {
  item: PortfolioItem;
  isPlayingPreview: boolean;
  onRequestPreview: (id: string | null) => void;
  onOpen: (item: PortfolioItem) => void;
}

function canHoverPlay(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function PortfolioCard({
  item,
  isPlayingPreview,
  onRequestPreview,
  onOpen,
}: PortfolioCardProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPlayingPreview && canHoverPlay()) {
      vid.currentTime = 0;
      const p = vid.play();
      if (p) {
        p.catch(() => {
          // Ignore browser autoplay interruption on quick hover exit
        });
      }
    } else {
      vid.pause();
    }
  }, [isPlayingPreview]);

  return (
    <article className="group flex flex-col">
      <button
        type="button"
        onClick={() => onOpen(item)}
        onMouseEnter={() => canHoverPlay() && onRequestPreview(item.id)}
        onMouseLeave={() => onRequestPreview(null)}
        className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#17191D] text-left transition-transform duration-300 ease-out group-hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-[#D6B98C] cursor-pointer"
        aria-label={`Play ${item.title} (${item.category}, ${item.durationLabel})`}
      >
        <img
          src={item.posterSrc}
          alt={`${item.title} — ${item.category}`}
          loading="lazy"
          className={`h-full w-full object-cover transition-opacity duration-300 ${
            isPlayingPreview ? "opacity-0" : "opacity-100"
          }`}
        />

        <video
          ref={videoRef}
          src={isPlayingPreview ? item.videoSrc : undefined}
          poster={item.posterSrc}
          muted
          loop
          playsInline
          preload="none"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            isPlayingPreview ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Subtle gradient for legibility */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0C]/85 via-transparent to-[#090A0C]/25" />

        {/* Top badges */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/15 bg-[#090A0C]/65 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#F7F7F5] backdrop-blur-sm">
            {item.durationLabel}
          </span>
          {item.isConcept && (
            <span className="rounded-full border border-white/10 bg-[#090A0C]/55 px-2 py-0.5 text-[10px] tracking-wide text-[#A1A5AC] backdrop-blur-sm">
              Concept
            </span>
          )}
        </div>

        {/* Center subtle play indicator */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-[#090A0C]/55 text-[#F7F7F5] backdrop-blur-md transition-all duration-300 group-hover:scale-105 group-hover:border-[#D6B98C]/60 group-hover:bg-[#090A0C]/75">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </span>
        </div>

        {/* Bottom minimal overlay */}
        <div className="absolute inset-x-3.5 bottom-3.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#D6B98C]">
            {item.category}
          </p>
          <h3 className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-[#F7F7F5] sm:text-[15px]">
            {item.title}
          </h3>
        </div>
      </button>
    </article>
  );
}
