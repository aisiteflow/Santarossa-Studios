"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_ITEMS,
  type PortfolioItem,
} from "@/config/media";
import { PortfolioCard } from "@/components/media/PortfolioCard";

const VideoViewerModal = dynamic(
  () =>
    import("@/components/media/VideoViewerModal").then(
      (m) => m.VideoViewerModal
    ),
  { ssr: false }
);

export function PortfolioCatalog() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const categoryParam = searchParams.get("category") || "all";
  const industryParam = searchParams.get("industry") || "";

  const [previewId, setPreviewId] = useState<string | null>(null);
  const [activeItem, setActiveItem] = useState<PortfolioItem | null>(null);

  const filteredItems = useMemo(() => {
    if (industryParam) {
      const matched = PORTFOLIO_ITEMS.filter((item) =>
        item.industries.some(
          (ind) => ind.toLowerCase() === industryParam.toLowerCase()
        )
      );
      if (matched.length > 0) return matched;
    }
    if (categoryParam === "all") return PORTFOLIO_ITEMS;
    return PORTFOLIO_ITEMS.filter((item) => item.categorySlug === categoryParam);
  }, [categoryParam, industryParam]);

  return (
    <>
      <div className="mt-10 flex flex-wrap items-center gap-2">
        {PORTFOLIO_CATEGORIES.map((cat) => {
          const active = !industryParam && categoryParam === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                router.push(
                  cat.slug === "all"
                    ? "/portfolio"
                    : `/portfolio?category=${cat.slug}`,
                  { scroll: false }
                );
              }}
              className={`rounded-full border px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[#F7F7F5] bg-[#F7F7F5] text-[#090A0C]"
                  : "border-white/12 bg-white/[0.03] text-[#A1A5AC] hover:border-white/25 hover:text-[#F7F7F5]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}

        {industryParam && (
          <button
            type="button"
            onClick={() => router.push("/portfolio", { scroll: false })}
            className="rounded-full border border-[#D6B98C]/40 bg-[#D6B98C]/10 px-4 py-2 text-xs font-medium text-[#D6B98C] cursor-pointer"
          >
            Industry: {industryParam} ×
          </button>
        )}
      </div>

      <div className="mt-10 grid grid-cols-2 gap-3.5 sm:gap-6 md:grid-cols-3">
        {filteredItems.map((item) => (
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

      <p className="mt-10 text-xs text-[#A1A5AC]">
        All featured pieces are concept advertisements created by Santarossa Studios to illustrate category direction and finish.
      </p>

      {activeItem && (
        <VideoViewerModal
          items={filteredItems}
          activeItem={activeItem}
          onClose={() => setActiveItem(null)}
          onSelect={setActiveItem}
        />
      )}
    </>
  );
}
