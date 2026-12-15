"use client";

import React from "react";
import Link from "next/link";

type ButtonVariant =
  | "primary-light" // White bg, black text (for dark surfaces)
  | "primary-dark" // Black bg, white text (for light surfaces)
  | "secondary-dark" // Subtle border on dark surface
  | "secondary-light" // Subtle border on light surface
  | "champagne" // Sparingly used accent button
  | "ghost";

type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  href?: string;
  prefetch?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  "primary-light":
    "bg-[#F7F7F5] text-[#090A0C] hover:bg-white shadow-sm",
  "primary-dark":
    "bg-[#111214] text-[#F7F7F5] hover:bg-[#1f2126] shadow-sm",
  "secondary-dark":
    "bg-transparent text-[#F7F7F5] border border-white/15 hover:border-white/35 hover:bg-white/[0.04]",
  "secondary-light":
    "bg-white text-[#111214] border border-black/15 hover:border-black/30 hover:bg-black/[0.02]",
  champagne:
    "bg-[#D6B98C] text-[#090A0C] hover:bg-[#e1c79f] font-semibold",
  ghost:
    "bg-transparent text-current hover:bg-white/[0.06]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs tracking-wide",
  md: "h-11 px-5 text-sm tracking-[0.01em]",
  lg: "h-12 px-7 text-sm tracking-[0.01em]",
};

export function Button({
  variant = "primary-light",
  size = "md",
  href,
  prefetch,
  fullWidth = false,
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (href) {
    return (
      <Link href={href} prefetch={prefetch} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
