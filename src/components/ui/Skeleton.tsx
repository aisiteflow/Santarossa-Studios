import React from "react";

export function Skeleton({
  className = "",
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg ${
        dark ? "bg-white/[0.06]" : "bg-zinc-200/70"
      } ${className}`}
    />
  );
}
