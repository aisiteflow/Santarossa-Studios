"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Play, Volume2, VolumeX } from "lucide-react";
import { HERO_SHOWREEL, PORTFOLIO_ITEMS, type PortfolioItem } from "@/config/media";
import { DEFAULT_PRICING_PACKAGES } from "@/config/pricing";
import { Button } from "@/components/ui/Button";

const VideoViewerModal = dynamic(
  () =>
    import("@/components/media/VideoViewerModal").then(
      (m) => m.VideoViewerModal
    ),
  { ssr: false }
);

export function HeroSection() {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [inView, setInView] = useState(true);
  const [viewerItem, setViewerItem] = useState<PortfolioItem | null>(null);

  const startingPrice = Math.min(...DEFAULT_PRICING_PACKAGES.map((p) => p.priceUsd));

  const leftTeaser = PORTFOLIO_ITEMS[0]; // Oceanview Villa
  const rightTeaser = PORTFOLIO_ITEMS[3]; // Saffron Grill

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (prefersReduced || viewerItem || !inView) {
      vid.pause();
    } else {
      vid.play().catch(() => {});
    }
  }, [prefersReduced, viewerItem, inView]);

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setMuted(vid.muted);
  };

  return (
    <>
      <section
        ref={sectionRef}
        className="relative overflow-hidden bg-[#090A0C] pt-28 pb-16 sm:pt-32 sm:pb-24 lg:min-h-[92vh] lg:flex lg:items-center"
      >
        {/* Lightweight CSS ambient lighting — zero full-bleed GPU blur image cost */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_42%,rgba(214,185,140,0.09),transparent_58%)]"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:px-8">
          {/* Editorial Copy Column */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] text-[#F7F7F5] sm:text-6xl lg:text-[74px]">
              Your vision.
              <span className="mt-1 block font-serif font-normal italic tracking-[-0.015em] text-[#D6B98C]">
                In motion.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-[#A1A5AC] sm:text-lg">
              We turn your photos, products and ideas into cinematic video ads.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button
                href="/dashboard/new-project"
                prefetch={false}
                variant="primary-light"
                size="lg"
              >
                Start a Project
              </Button>
              <Button href="#selected-work" variant="secondary-dark" size="lg">
                Watch Our Work
              </Button>
            </div>

            <p className="mt-5 text-xs font-medium tracking-[0.08em] uppercase text-[#A1A5AC]">
              From ${startingPrice} per video.
            </p>
          </motion.div>

          {/* Intentional 9:16 Multi-Frame Vertical Cinema Showcase */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex items-center justify-center"
          >
            <div className="relative flex w-full max-w-[540px] items-center justify-center">
              {/* Left recessed 9:16 frame */}
              <button
                type="button"
                onClick={() => setViewerItem(leftTeaser)}
                aria-label={`Watch ${leftTeaser.title}`}
                className="group relative -mr-8 hidden aspect-[9/16] w-40 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#17191D] opacity-55 shadow-xl transition-all duration-300 hover:z-20 hover:scale-[1.03] hover:opacity-95 sm:block cursor-pointer"
              >
                <Image
                  src={leftTeaser.posterSrc}
                  alt={leftTeaser.category}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span className="absolute bottom-3 left-3 right-3 text-left text-[10px] font-medium uppercase tracking-wider text-[#F7F7F5]">
                  {leftTeaser.category}
                </span>
              </button>

              {/* Center featured 9:16 showreel */}
              <div className="relative z-10 aspect-[9/16] w-full max-w-[270px] overflow-hidden rounded-[24px] border border-white/15 bg-[#111317] shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:max-w-[300px]">
                {prefersReduced ? (
                  <Image
                    src={HERO_SHOWREEL.posterSrc}
                    alt="Santarossa Studios showreel preview"
                    fill
                    priority
                    sizes="300px"
                    className="object-cover"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    src={HERO_SHOWREEL.videoSrc}
                    poster={HERO_SHOWREEL.posterSrc}
                    autoPlay
                    muted={muted}
                    loop
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0C]/80 via-transparent to-[#090A0C]/30" />

                <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between">
                  <span className="rounded-full border border-white/15 bg-[#090A0C]/65 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[#F7F7F5] backdrop-blur-md">
                    Showreel
                  </span>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? "Unmute showreel" : "Mute showreel"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#090A0C]/70 text-[#F7F7F5] backdrop-blur-md transition-colors hover:border-[#D6B98C]/60 hover:text-[#D6B98C] cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#D6B98C]">
                      Santarossa Studios
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#F7F7F5]">
                      Selected Campaigns · {HERO_SHOWREEL.durationLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewerItem(PORTFOLIO_ITEMS[1])}
                    aria-label="Open full portfolio viewer"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F7F7F5] text-[#090A0C] transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  </button>
                </div>
              </div>

              {/* Right recessed 9:16 frame */}
              <button
                type="button"
                onClick={() => setViewerItem(rightTeaser)}
                aria-label={`Watch ${rightTeaser.title}`}
                className="group relative -ml-8 hidden aspect-[9/16] w-40 shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#17191D] opacity-55 shadow-xl transition-all duration-300 hover:z-20 hover:scale-[1.03] hover:opacity-95 sm:block cursor-pointer"
              >
                <Image
                  src={rightTeaser.posterSrc}
                  alt={rightTeaser.category}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span className="absolute bottom-3 left-3 right-3 text-left text-[10px] font-medium uppercase tracking-wider text-[#F7F7F5]">
                  {rightTeaser.category}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {viewerItem && (
        <VideoViewerModal
          items={PORTFOLIO_ITEMS}
          activeItem={viewerItem}
          onClose={() => setViewerItem(null)}
          onSelect={setViewerItem}
        />
      )}
    </>
  );
}
