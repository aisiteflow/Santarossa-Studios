import React from "react";
import { BRAND_CONFIG } from "@/config/brand";

interface BrandLogoProps {
  tone?: "light" | "dark";
  variant?: "full" | "compact" | "markOnly";
  className?: string;
}

/**
 * Custom geometric "SS" monogram + stacked Santarossa Studios wordmark.
 * Works cleanly on dark (#090A0C) and light (#F7F7F5 / #FFFFFF) surfaces.
 */
export function BrandLogo({
  tone = "light",
  variant = "full",
  className = "",
}: BrandLogoProps) {
  const isLightText = tone === "light";
  const primaryStroke = isLightText ? "#F7F7F5" : "#111214";
  const accentStroke = isLightText ? "#D6B98C" : "#9E7E4E";
  const primaryText = isLightText ? "text-[#F7F7F5]" : "text-[#111214]";
  const subText = isLightText ? "text-[#A1A5AC]" : "text-[#575B64]";

  const iconSize = variant === "compact" ? 28 : 34;

  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="9"
          stroke={primaryStroke}
          strokeOpacity="0.18"
          strokeWidth="1.2"
        />
        {/* Interlocking geometric S-monogram */}
        <path
          d="M17.5 13C17.5 11.3431 16.1569 10 14.5 10H12.2C10.1565 10 8.5 11.6565 8.5 13.7C8.5 15.7435 10.1565 17.4 12.2 17.4H14.8C16.8435 17.4 18.5 19.0565 18.5 21.1C18.5 23.1435 16.8435 24.8 14.8 24.8H11.8C9.97746 24.8 8.5 23.3225 8.5 21.5"
          stroke={primaryStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M31.5 18.5C31.5 16.8431 30.1569 15.5 28.5 15.5H26.2C24.1565 15.5 22.5 17.1565 22.5 19.2C22.5 21.2435 24.1565 22.9 26.2 22.9H28.8C30.8435 22.9 32.5 24.5565 32.5 26.6C32.5 28.6435 30.8435 30.3 28.8 30.3H25.8C23.9775 30.3 22.5 28.8225 22.5 27"
          stroke={accentStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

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
