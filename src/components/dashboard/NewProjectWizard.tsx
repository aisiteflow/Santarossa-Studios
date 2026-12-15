"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Package,
  Sparkles,
  UserCheck,
  Utensils,
  Video,
} from "lucide-react";
import { DEFAULT_PRICING_PACKAGES } from "@/config/pricing";
import {
  AssetUploader,
  type StagedUploadFile,
} from "@/components/media/AssetUploader";
import { Button } from "@/components/ui/Button";
import { useWorkspaceProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { createClient } from "@/lib/supabase/client";
import { sanitizeStorageFileName } from "@/lib/format";
import type { OrderRow, PackageId } from "@/types/database";
import type {
  CreativeStyleOption,
  MusicOption,
  VideoFormatOption,
  VideoLanguageOption,
  VoiceoverOption,
  WizardCategory,
} from "@/types/platform";

const VIDEO_CATEGORIES: {
  id: WizardCategory;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "Product Commercial", subtitle: "Showcase features & packaging", icon: Package },
  { id: "Real Estate Walkthrough", subtitle: "Listings & architectural tours", icon: Building2 },
  { id: "Automotive Ad", subtitle: "Dealerships & luxury fleets", icon: Car },
  { id: "Restaurant Ad", subtitle: "Dishes, ambiance & offers", icon: Utensils },
  { id: "AI UGC Video", subtitle: "Creator-style social ads", icon: UserCheck },
  { id: "Business Promotion", subtitle: "Clinics, fitness & services", icon: Sparkles },
  { id: "Something Else", subtitle: "Custom concept or format", icon: Video },
];

const FORMATS: VideoFormatOption[] = ["Vertical 9:16", "Landscape 16:9", "Square 1:1"];
const LANGUAGES: VideoLanguageOption[] = ["English", "Spanish", "French", "Arabic", "Other"];
const STYLES: CreativeStyleOption[] = [
  "Cinematic",
  "Luxury",
  "Modern",
  "Emotional",
  "Energetic",
  "Minimal",
  "UGC",
  "Surprise Me",
];
const MUSIC_OPTIONS: MusicOption[] = [
  "Cinematic",
  "Upbeat",
  "Luxury",
  "Emotional",
  "No Music",
  "Choose for Me",
];
const VOICEOVER_OPTIONS: VoiceoverOption[] = [
  "Male",
  "Female",
  "My Own Recording",
  "No Voiceover",
  "Choose for Me",
];

function parseCategoryParam(val: string | null): WizardCategory {
  return VIDEO_CATEGORIES.find((c) => c.id === val)?.id || "Product Commercial";
}

function parseStyleParam(val: string | null): CreativeStyleOption {
  return STYLES.find((s) => s === val) || "Cinematic";
}

function parsePackageParam(val: string | null): PackageId {
  if (val === "30s" || val === "45s" || val === "60s") return val;
  return "45s";
}

export function NewProjectWizard() {
  const searchParams = useSearchParams();
  const profile = useWorkspaceProfile();
  const { pushToast } = useToast();

  const initialPackage = parsePackageParam(searchParams.get("package"));
  const initialCategory = parseCategoryParam(searchParams.get("category"));
  const initialStyle = parseStyleParam(searchParams.get("style"));
  const referenceTitle = searchParams.get("reference") || "";

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<OrderRow | null>(null);
  const [showOptional, setShowOptional] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1
  const [category, setCategory] = useState<WizardCategory>(initialCategory);
  const [packageId, setPackageId] = useState<PackageId>(initialPackage);
  const [format, setFormat] = useState<VideoFormatOption>("Vertical 9:16");
  const [requestAdditionalFormats, setRequestAdditionalFormats] = useState(false);
  const [language, setLanguage] = useState<VideoLanguageOption>(
    (LANGUAGES.find((l) => l === profile.preferred_language) as VideoLanguageOption) ||
      "English"
  );

  // Step 2 (files)
  const [files, setFiles] = useState<StagedUploadFile[]>([]);
  const [referenceLink, setReferenceLink] = useState("");

  // Step 3 (vision)
  const [projectName, setProjectName] = useState(
    referenceTitle ? `${referenceTitle.split("—")[0].trim()} Style Ad` : ""
  );
  const [businessName, setBusinessName] = useState(profile.business_name || "");
  const [ideaDescription, setIdeaDescription] = useState(
    referenceTitle
      ? `Create a video inspired by "${referenceTitle}" tailored to our brand.`
      : ""
  );
  const [noScriptNeedCreation, setNoScriptNeedCreation] = useState(true);
  const [storylineOrScript, setStorylineOrScript] = useState("");
  const [creativeStyle, setCreativeStyle] = useState<CreativeStyleOption>(initialStyle);
  const [musicOption, setMusicOption] = useState<MusicOption>("Choose for Me");
  const [voiceoverOption, setVoiceoverOption] =
    useState<VoiceoverOption>("Choose for Me");
  const [callToAction, setCallToAction] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  const selectedPackage = useMemo(
    () =>
      DEFAULT_PRICING_PACKAGES.find((p) => p.id === packageId) ||
      DEFAULT_PRICING_PACKAGES[1],
    [packageId]
  );

  const goNext = () => {
    setError(null);
    if (step === 3) {
      if (!projectName.trim()) {
        setError("Please enter a project name.");
        return;
      }
      if (!businessName.trim()) {
        setError("Please enter your business name.");
        return;
      }
      if (!ideaDescription.trim()) {
        setError("Please describe your video idea.");
        return;
      }
    }
    setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitOrder = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const supabase = createClient();

      // 1. Insert order row (trigger generates order_number and enforces authoritative price)
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .insert({
          client_id: profile.id,
          project_name: projectName.trim(),
          business_name: businessName.trim(),
          category,
          package_id: packageId,
          duration_seconds: selectedPackage.durationSeconds,
          price_usd: selectedPackage.priceUsd,
          format,
          request_additional_formats: requestAdditionalFormats,
          language,
          idea_description: ideaDescription.trim(),
          no_script_need_creation: noScriptNeedCreation,
          storyline_or_script: storylineOrScript.trim(),
          creative_style: creativeStyle,
          music_option: musicOption,
          voiceover_option: voiceoverOption,
          call_to_action: callToAction.trim(),
          special_instructions: specialInstructions.trim(),
          reference_link: referenceLink.trim(),
        })
        .select("*")
        .single();

      if (orderError || !orderData) {
        setError(orderError?.message || "Failed to create order.");
        return;
      }

      const createdOrder = orderData as OrderRow;

      // 2. Upload any attached files into private client-assets/<userId>/<orderId>/
      if (files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          const item = files[i];
          setUploadProgress(`Uploading file ${i + 1} of ${files.length}...`);
          const safeName = `${Date.now()}-${i}-${sanitizeStorageFileName(item.file.name)}`;
          const storagePath = `${profile.id}/${createdOrder.id}/${safeName}`;

          const { error: uploadErr } = await supabase.storage
            .from("client-assets")
            .upload(storagePath, item.file, { upsert: false });

          if (uploadErr) {
            setError(
              `Order ${createdOrder.order_number} was created, but uploading ${item.file.name} failed: ${uploadErr.message}`
            );
            setSubmittedOrder(createdOrder);
            return;
          }

          await supabase.from("order_assets").insert({
            order_id: createdOrder.id,
            uploader_id: profile.id,
            category: item.category,
            file_name: item.file.name,
            mime_type: item.file.type || "application/octet-stream",
            size_bytes: item.file.size,
            storage_path: storagePath,
          });
        }
      }

      setUploadProgress(null);
      setSubmittedOrder(createdOrder);
      pushToast({
        title: "Order submitted",
        description: `${createdOrder.order_number} has been created.`,
        variant: "success",
      });
    } catch {
      setError("Unexpected error submitting order.");
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  if (submittedOrder) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-black/10 bg-white p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FBF6EC] text-[#7B5D2E]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#7B5D2E]">
          Order Submitted
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#111214] sm:text-3xl">
          Your order has been received.
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          Order <strong className="text-[#111214]">{submittedOrder.order_number}</strong> is saved in your workspace. Our team will confirm payment and begin production.
        </p>

        {error && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            {error}
          </p>
        )}

        <div className="mt-7 rounded-xl border border-black/10 bg-[#F7F7F5] p-5 text-left text-sm">
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-zinc-500">Project</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">
                {submittedOrder.project_name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Duration & Total</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">
                {submittedOrder.duration_seconds}s — ${submittedOrder.price_usd} USD
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            href={`/dashboard/projects/${submittedOrder.id}`}
            variant="primary-dark"
            size="lg"
          >
            View Order
          </Button>
          <Button href="/dashboard" variant="secondary-light" size="lg">
            Return to Overview
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
          {[
            { num: 1, label: "Video" },
            { num: 2, label: "Files" },
            { num: 3, label: "Vision" },
            { num: 4, label: "Review" },
          ].map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num <= step) setStep(item.num as 1 | 2 | 3 | 4);
                }}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                  active
                    ? "bg-[#111214] text-white"
                    : done
                    ? "bg-zinc-100 text-[#111214] cursor-pointer"
                    : "text-zinc-400"
                }`}
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full text-[10px]">
                  {done ? <Check className="h-3 w-3" /> : item.num}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-8 rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
              Step 1 of 4
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111214]">
              What would you like to create?
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {VIDEO_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    selected
                      ? "border-[#111214] bg-[#111214] text-white"
                      : "border-black/10 bg-[#F7F7F5] text-[#111214] hover:border-black/30"
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      selected ? "text-[#D6B98C]" : "text-zinc-600"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold">{cat.id}</p>
                    <p
                      className={`mt-0.5 text-xs ${
                        selected ? "text-zinc-300" : "text-zinc-500"
                      }`}
                    >
                      {cat.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#111214]">Video length</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {DEFAULT_PRICING_PACKAGES.map((pkg) => {
                const selected = packageId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setPackageId(pkg.id)}
                    className={`flex flex-col rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      selected
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-[#111214] hover:border-black/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider opacity-75">
                        {pkg.tierName}
                      </span>
                      {pkg.recommended && (
                        <span className="rounded-full bg-[#D6B98C] px-2 py-0.5 text-[10px] font-semibold text-[#090A0C]">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-base font-semibold">
                      {pkg.durationSeconds} seconds — ${pkg.priceUsd}
                    </p>
                    <p
                      className={`mt-1 text-xs ${
                        selected ? "text-zinc-300" : "text-zinc-500"
                      }`}
                    >
                      {pkg.tagline}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[#111214]">Video format</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {FORMATS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`rounded-full border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                      format === fmt
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-[#111214]"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requestAdditionalFormats}
                  onChange={(e) => setRequestAdditionalFormats(e.target.checked)}
                  className="h-4 w-4 accent-[#111214]"
                />
                <span>Request additional aspect ratios for review</span>
              </label>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#111214]">Video language</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`rounded-full border px-3.5 py-2 text-xs font-medium cursor-pointer ${
                      language === lang
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-[#111214]"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6 rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
              Step 2 of 4
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111214]">
              Upload your files.
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Files are stored privately in your workspace. You can also continue with a reference link or idea only.
            </p>
          </div>

          <AssetUploader
            files={files}
            referenceLink={referenceLink}
            onChangeFiles={setFiles}
            onChangeReferenceLink={setReferenceLink}
          />
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6 rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
              Step 3 of 4
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111214]">
              What&apos;s your vision?
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wiz-proj-name" className="block text-xs font-semibold text-zinc-700">
                Project name *
              </label>
              <input
                id="wiz-proj-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., Sunset Penthouse Launch"
                className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>

            <div>
              <label htmlFor="wiz-biz-name" className="block text-xs font-semibold text-zinc-700">
                Business name *
              </label>
              <input
                id="wiz-biz-name"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Your company or brand"
                className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wiz-idea" className="block text-xs font-semibold text-zinc-700">
              Describe your idea *
            </label>
            <textarea
              id="wiz-idea"
              rows={3}
              value={ideaDescription}
              onChange={(e) => setIdeaDescription(e.target.value)}
              placeholder='Example: "Create a luxury video for my new property using these photos."'
              className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214]"
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-black/10 bg-[#F7F7F5] px-4 py-3 text-sm text-[#111214] cursor-pointer">
            <input
              type="checkbox"
              checked={noScriptNeedCreation}
              onChange={(e) => setNoScriptNeedCreation(e.target.checked)}
              className="h-4 w-4 accent-[#111214]"
            />
            <span>I don&apos;t have a script. Create one for me.</span>
          </label>

          <div>
            <span className="block text-xs font-semibold text-zinc-700">Creative style</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCreativeStyle(st)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                    creativeStyle === st
                      ? "border-[#111214] bg-[#111214] text-white"
                      : "border-black/10 bg-[#F7F7F5] text-zinc-700"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold text-zinc-700">Music</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {MUSIC_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMusicOption(m)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      musicOption === m
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-zinc-700"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-zinc-700">Voiceover</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {VOICEOVER_OPTIONS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVoiceoverOption(v)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      voiceoverOption === v
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-zinc-700"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-black/10">
            <button
              type="button"
              onClick={() => setShowOptional((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[#111214] cursor-pointer"
            >
              <span>Optional details (script, call to action, special notes)</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showOptional ? "rotate-180" : ""}`}
              />
            </button>

            {showOptional && (
              <div className="space-y-4 border-t border-black/10 p-4">
                {!noScriptNeedCreation && (
                  <div>
                    <label htmlFor="wiz-script" className="block text-xs font-medium text-zinc-600">
                      Storyline or script
                    </label>
                    <textarea
                      id="wiz-script"
                      rows={3}
                      value={storylineOrScript}
                      onChange={(e) => setStorylineOrScript(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="wiz-cta" className="block text-xs font-medium text-zinc-600">
                      Call to action
                    </label>
                    <input
                      id="wiz-cta"
                      type="text"
                      value={callToAction}
                      onChange={(e) => setCallToAction(e.target.value)}
                      placeholder="e.g., Book a private tour"
                      className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                    />
                  </div>
                  <div>
                    <label htmlFor="wiz-notes" className="block text-xs font-medium text-zinc-600">
                      Special instructions
                    </label>
                    <input
                      id="wiz-notes"
                      type="text"
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
            Step 4 of 4
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111214]">
            Review and submit order
          </h2>

          <div className="mt-6 divide-y divide-black/10 rounded-xl border border-black/10 bg-[#F7F7F5]">
            <div className="flex items-start justify-between gap-4 p-4">
              <div>
                <p className="text-xs font-medium text-zinc-500">Project & Vision</p>
                <p className="mt-1 text-sm font-semibold text-[#111214]">
                  {projectName} · {businessName}
                </p>
                <p className="mt-1 text-xs text-zinc-600">{ideaDescription}</p>
              </div>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs font-medium text-[#111214] underline cursor-pointer"
              >
                Edit
              </button>
            </div>

            <div className="flex items-start justify-between gap-4 p-4">
              <div>
                <p className="text-xs font-medium text-zinc-500">Specifications</p>
                <p className="mt-1 text-sm font-semibold text-[#111214]">
                  {category} · {selectedPackage.durationSeconds} seconds · {format}
                </p>
                <p className="mt-0.5 text-xs text-zinc-600">
                  Style: {creativeStyle} · Language: {language} · Includes 1 revision
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-medium text-[#111214] underline cursor-pointer"
              >
                Edit
              </button>
            </div>

            <div className="flex items-start justify-between gap-4 p-4">
              <div>
                <p className="text-xs font-medium text-zinc-500">Files</p>
                <p className="mt-1 text-sm font-semibold text-[#111214]">
                  {files.length} file{files.length === 1 ? "" : "s"} ready to upload
                  {referenceLink ? " + reference link" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-medium text-[#111214] underline cursor-pointer"
              >
                Edit
              </button>
            </div>

            <div className="flex items-center justify-between p-4">
              <span className="text-sm font-semibold text-[#111214]">Order Total</span>
              <span className="text-2xl font-semibold text-[#111214]">
                ${selectedPackage.priceUsd} USD
              </span>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-zinc-600">
            Online card checkout is not yet enabled; our studio team confirms payment with you directly once your order is received.
          </p>

          {error && (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-500">{uploadProgress || ""}</span>
            <Button
              type="button"
              variant="primary-dark"
              size="lg"
              disabled={submitting}
              onClick={handleSubmitOrder}
            >
              {submitting ? uploadProgress || "Submitting..." : "Submit Order"}
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="secondary-light"
          disabled={step === 1 || submitting}
          onClick={() => {
            setError(null);
            setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s));
          }}
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        {step < 4 && (
          <Button type="button" variant="primary-dark" onClick={goNext}>
            Continue
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
