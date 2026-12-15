import React from "react";
import Image from "next/image";
import { BRAND_CONFIG } from "@/config/brand";

interface BrandLogoProps {
  tone?: "light" | "dark";
  variant?: "full" | "compact" | "markOnly";
  className?: string;
}

/**
 * Santarossa Studios primary brand logo using the transparent crimson/coral S mark
 * paired with stacked SANTAROSSA / STUDIOS typography.
 */
export function BrandLogo({
  tone = "light",
  variant = "full",
  className = "",
}: BrandLogoProps) {
  const isLightText = tone === "light";
  const primaryText = isLightText ? "text-[#F7F7F5]" : "text-[#111214]";
  const subText = isLightText ? "text-[#A1A5AC]" : "text-[#575B64]";

  const iconSize = variant === "compact" ? 30 : 36;

  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <Image
        src="/brand/santarossa-logo.png"
        alt="Santarossa Studios logo"
        width={iconSize}
        height={iconSize}
        priority
        className="shrink-0 object-contain"
      />

      {variant !== "markOnly" && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-semibold uppercase ${primaryText} ${
              variant === "compact"
                ? "text-[11px] tracking-[0.22em]"
                : "text-[12px] tracking-[0.26em]"
            }`}
          >
            {BRAND_CONFIG.wordmarkTop}
          </span>
          <span
            className={`mt-1 font-medium uppercase ${subText} ${
              variant === "compact"
                ? "text-[9px] tracking-[0.3em]"
                : "text-[9.5px] tracking-[0.34em]"
            }`}
          >
            {BRAND_CONFIG.wordmarkBottom}
          </span>
        </span>
      )}
    </span>
  );
}
