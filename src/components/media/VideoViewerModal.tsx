"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { PortfolioItem } from "@/config/media";
import { Button } from "@/components/ui/Button";

interface VideoViewerModalProps {
  items: PortfolioItem[];
  activeItem: PortfolioItem | null;
  onClose: () => void;
  onSelect: (item: PortfolioItem) => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VideoViewerModal({
  items,
  activeItem,
  onClose,
  onSelect,
}: VideoViewerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const currentIndex = activeItem
    ? items.findIndex((i) => i.id === activeItem.id)
    : -1;

  const goPrev = useCallback(() => {
    if (currentIndex < 0 || items.length === 0) return;
    const prevIdx = (currentIndex - 1 + items.length) % items.length;
    onSelect(items[prevIdx]);
  }, [currentIndex, items, onSelect]);

  const goNext = useCallback(() => {
    if (currentIndex < 0 || items.length === 0) return;
    const nextIdx = (currentIndex + 1) % items.length;
    onSelect(items[nextIdx]);
  }, [currentIndex, items, onSelect]);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setPlaying(true);
    } else {
      vid.pause();
      setPlaying(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setMuted(vid.muted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (!activeItem) return;
    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = 0;
      vid.muted = muted;
      const p = vid.play();
      if (p) {
        p.catch(() => {
          // If browser blocks unmuted autoplay on direct open, fall back to muted
          vid.muted = true;
          setMuted(true);
          vid.play().catch(() => setPlaying(false));
        });
      }
    }
  }, [activeItem, muted]);

  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      }
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
      if (e.key.toLowerCase() === "m") toggleMute();
      if (e.key.toLowerCase() === "f") toggleFullscreen();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem, onClose, togglePlay, goPrev, goNext, toggleMute, toggleFullscreen]);

  const createLikeThisHref = activeItem
    ? `/dashboard/new-project?category=${encodeURIComponent(
        activeItem.wizardCategory
      )}&style=${encodeURIComponent(
        activeItem.creativeStyle
      )}&reference=${encodeURIComponent(activeItem.title)}`
    : "/dashboard/new-project";

  return (
    <AnimatePresence>
      {activeItem && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={onClose}
        >
          <div
            ref={containerRef}
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              if (diff > 55) goPrev();
              if (diff < -55) goNext();
              touchStartX.current = null;
            }}
            className="relative flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#090A0C] text-[#F7F7F5] shadow-2xl md:grid md:grid-cols-[minmax(0,360px)_1fr]"
          >
            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close video viewer"
              className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#090A0C]/80 text-[#F7F7F5] backdrop-blur-sm transition-colors hover:bg-white/15 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* 9:16 Stage */}
            <div className="relative flex items-center justify-center bg-black">
              <div className="relative aspect-[9/16] max-h-[70vh] w-full max-w-[360px] bg-black md:max-h-[82vh]">
                <video
                  ref={videoRef}
                  key={activeItem.id}
                  src={activeItem.videoSrc}
                  poster={activeItem.posterSrc}
                  playsInline
                  loop
                  onClick={togglePlay}
                  onLoadStart={() => {
                    setCurrentTime(0);
                    setDuration(activeItem.durationSeconds);
                  }}
                  onTimeUpdate={() => {
                    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
                  }}
                  onLoadedMetadata={() => {
                    if (videoRef.current?.duration) setDuration(videoRef.current.duration);
                  }}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  className="h-full w-full cursor-pointer object-cover"
                />

                {/* Prev / Next arrows overlaid delicately */}
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous video"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/55 p-2 text-white backdrop-blur-sm hover:bg-black/80 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next video"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/55 p-2 text-white backdrop-blur-sm hover:bg-black/80 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                {/* Player Controls */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-3 pt-8">
                  <input
                    type="range"
                    aria-label="Video progress"
                    min={0}
                    max={duration || activeItem.durationSeconds}
                    step={0.1}
                    value={Math.min(currentTime, duration || activeItem.durationSeconds)}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setCurrentTime(next);
                      if (videoRef.current) videoRef.current.currentTime = next;
                    }}
                    className="mb-2 h-1 w-full cursor-pointer accent-[#D6B98C]"
                  />
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={playing ? "Pause" : "Play"}
                        className="rounded-full p-1.5 hover:bg-white/15 cursor-pointer"
                      >
                        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={muted ? "Unmute" : "Mute"}
                        className="rounded-full p-1.5 hover:bg-white/15 cursor-pointer"
                      >
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                      <span className="tabular-nums text-[11px] text-[#A1A5AC]">
                        {formatClock(currentTime)} / {formatClock(duration)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label="Fullscreen"
                      className="rounded-full p-1.5 hover:bg-white/15 cursor-pointer"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Details & Action Column */}
            <div className="flex flex-col justify-between p-5 sm:p-8">
              <div>
                <div className="flex flex-wrap items-center gap-2 pr-10">
                  <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#D6B98C]">
                    {activeItem.category}
                  </span>
                  {activeItem.isConcept && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] text-[#A1A5AC]">
                      Concept Advertisement
                    </span>
                  )}
                </div>
                <h2 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
                  {activeItem.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#A1A5AC]">
                  {activeItem.shortSummary}
                </p>

                <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 text-xs">
                  <div>
                    <dt className="text-[#A1A5AC]">Duration</dt>
                    <dd className="mt-1 font-medium text-[#F7F7F5]">
                      {activeItem.durationSeconds} seconds
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A5AC]">Format</dt>
                    <dd className="mt-1 font-medium text-[#F7F7F5]">Vertical 9:16</dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A5AC]">Creative Style</dt>
                    <dd className="mt-1 font-medium text-[#F7F7F5]">
                      {activeItem.creativeStyle}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A5AC]">Category</dt>
                    <dd className="mt-1 font-medium text-[#F7F7F5]">
                      {activeItem.wizardCategory}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-8 flex flex-col gap-3 border-t border-white/10 pt-6">
                <Button href={createLikeThisHref} variant="primary-light" size="lg" fullWidth>
                  Create a Video Like This
                </Button>
                <div className="flex items-center justify-between text-xs text-[#A1A5AC]">
                  <span>
                    {currentIndex + 1} of {items.length}
                  </span>
                  <span>Use ← → keys or swipe to browse</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
