import React from "react";
import { Check } from "lucide-react";
import { ordersService } from "@/services/orders.service";
import type { ProjectStatus } from "@/types/platform";

const STAGES = [
  { code: "01", label: "Order Received" },
  { code: "02", label: "Creative Preparation" },
  { code: "03", label: "In Production" },
  { code: "04", label: "Ready for Review" },
  { code: "05", label: "Completed" },
];

export function ProgressTimeline({ status }: { status: ProjectStatus }) {
  const activeStage = ordersService.getTimelineStageIndex(status);

  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#111214]">Production Progress</h2>
        {status === "Revision Requested" && (
          <span className="text-xs font-medium text-orange-700">
            Revision requested — awaiting updated cut
          </span>
        )}
        {status === "Draft" && (
          <span className="text-xs text-zinc-500">Saved as draft — not yet submitted</span>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-5 sm:gap-2">
        {STAGES.map((stage, idx) => {
          const isComplete = status === "Completed" ? true : idx < activeStage;
          const isCurrent = status !== "Completed" && idx === activeStage;
          return (
            <div key={stage.code} className="relative flex items-center gap-3 sm:flex-col sm:items-start">
              <div className="flex w-auto items-center gap-2 sm:w-full">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors ${
                    isComplete
                      ? "border-[#111214] bg-[#111214] text-white"
                      : isCurrent
                      ? "border-[#D6B98C] bg-[#FBF6EC] text-[#7B5D2E]"
                      : "border-zinc-200 bg-zinc-50 text-zinc-400"
                  }`}
                >
                  {isComplete ? <Check className="h-3.5 w-3.5" /> : stage.code}
                </span>
                {idx < STAGES.length - 1 && (
                  <span
                    className={`hidden h-px flex-1 sm:block ${
                      isComplete ? "bg-[#111214]" : "bg-zinc-200"
                    }`}
                  />
                )}
              </div>

              <div>
                <p
                  className={`text-xs font-medium ${
                    isComplete || isCurrent ? "text-[#111214]" : "text-zinc-400"
                  }`}
                >
                  {stage.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
