"use client";

import React, { useRef, useState } from "react";
import { Clock, Maximize2, Pause, Play, Volume2, VolumeX } from "lucide-react";

interface ReviewVideoPlayerProps {
  src?: string;
  poster?: string;
  title: string;
  onCaptureTimestamp?: (formatted: string) => void;
}

export function formatVideoTimestamp(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ReviewVideoPlayer({
  src,
  poster,
  title,
  onCaptureTimestamp,
}: ReviewVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  if (!src) {
    return (
      <div className="flex aspect-[9/16] max-h-[520px] w-full flex-col items-center justify-center rounded-2xl border border-black/10 bg-[#111317] p-6 text-center text-[#F7F7F5]">
        <p className="text-sm font-medium">Preview file unavailable in this browser session</p>
        <p className="mt-1.5 max-w-xs text-xs text-[#A1A5AC]">
          Local studio uploads are kept in browser memory for the active session and do not persist across a refresh.
        </p>
      </div>
    );
  }

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setPlaying(true);
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#090A0C] text-[#F7F7F5] shadow-lg">
      <div className="relative flex justify-center bg-black">
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          playsInline
          onClick={togglePlay}
          onTimeUpdate={() => {
            if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
          }}
          onLoadedMetadata={() => {
            if (videoRef.current?.duration) setDuration(videoRef.current.duration);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          aria-label={title}
          className="aspect-[9/16] max-h-[520px] w-auto cursor-pointer object-contain"
        />
      </div>

      <div className="border-t border-white/10 bg-[#111317] px-4 py-3">
        <input
          type="range"
          aria-label="Seek review video"
          min={0}
          max={duration || 45}
          step={0.1}
          value={Math.min(currentTime, duration || 45)}
          onChange={(e) => {
            const next = Number(e.target.value);
            setCurrentTime(next);
            if (videoRef.current) videoRef.current.currentTime = next;
          }}
          className="mb-2.5 h-1.5 w-full cursor-pointer accent-[#D6B98C]"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause" : "Play"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!videoRef.current) return;
                videoRef.current.muted = !videoRef.current.muted;
                setMuted(videoRef.current.muted);
              }}
              aria-label={muted ? "Unmute" : "Mute"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <span className="text-xs tabular-nums text-[#A1A5AC]">
              {formatVideoTimestamp(currentTime)} / {formatVideoTimestamp(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onCaptureTimestamp && (
              <button
                type="button"
                onClick={() => onCaptureTimestamp(formatVideoTimestamp(currentTime))}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B98C]/40 bg-[#D6B98C]/10 px-3 py-1 text-xs font-medium text-[#D6B98C] hover:bg-[#D6B98C]/20 cursor-pointer"
              >
                <Clock className="h-3 w-3" />
                Use Timestamp ({formatVideoTimestamp(currentTime)})
              </button>
            )}
            <button
              type="button"
              onClick={() => videoRef.current?.requestFullscreen?.().catch(() => {})}
              aria-label="Fullscreen"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
