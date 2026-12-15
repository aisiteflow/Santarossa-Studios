import React from "react";
import { Film } from "lucide-react";
import { Button } from "./Button";

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  theme?: "light" | "dark";
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  theme = "light",
  icon,
}: EmptyStateProps) {
  const isDark = theme === "dark";
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border px-6 py-16 text-center ${
        isDark
          ? "border-white/10 bg-[#111317] text-[#F7F7F5]"
          : "border-black/10 bg-white text-[#111214]"
      }`}
    >
      <div
        className={`mb-5 flex h-12 w-12 items-center justify-center rounded-full border ${
          isDark
            ? "border-[#D6B98C]/30 bg-[#D6B98C]/10 text-[#D6B98C]"
            : "border-black/10 bg-[#F7F7F5] text-[#111214]"
        }`}
      >
        {icon || <Film className="h-5 w-5" strokeWidth={1.5} />}
      </div>
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      {description && (
        <p
          className={`mt-2 max-w-md text-sm leading-relaxed ${
            isDark ? "text-[#A1A5AC]" : "text-zinc-600"
          }`}
        >
          {description}
        </p>
      )}
      {actionLabel && (
        <div className="mt-6">
          <Button
            href={actionHref}
            onClick={onAction}
            variant={isDark ? "primary-light" : "primary-dark"}
          >
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
