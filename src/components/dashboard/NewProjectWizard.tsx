"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Lock,
  Package,
  Save,
  Sparkles,
  UserCheck,
  Utensils,
  Video,
} from "lucide-react";
import { useDemoStore } from "@/context/DemoStoreContext";
import { AssetUploader } from "@/components/media/AssetUploader";
import { Button } from "@/components/ui/Button";
import { paymentService } from "@/services/payment.service";
import type {
  CreativeStyleOption,
  DurationPackageId,
  MusicOption,
  Project,
  ProjectAsset,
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
  const match = VIDEO_CATEGORIES.find((c) => c.id === val);
  return match ? match.id : "Product Commercial";
}

function parseStyleParam(val: string | null): CreativeStyleOption {
  const match = STYLES.find((s) => s === val);
  return match || "Cinematic";
}

function parsePackageParam(val: string | null): DurationPackageId {
  if (val === "30s" || val === "45s" || val === "60s") return val;
  return "45s";
}

export function NewProjectWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pricing, clientProfile, createProject, pushToast } = useDemoStore();

  const initialPackage = parsePackageParam(searchParams.get("package"));
  const initialCategory = parseCategoryParam(searchParams.get("category"));
  const initialStyle = parseStyleParam(searchParams.get("style"));
  const referenceTitle = searchParams.get("reference") || "";

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submittedProject, setSubmittedProject] = useState<Project | null>(null);
  const [showAdvancedBrief, setShowAdvancedBrief] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Step 1 state
  const [category, setCategory] = useState<WizardCategory>(initialCategory);
  const [packageId, setPackageId] = useState<DurationPackageId>(initialPackage);
  const [format, setFormat] = useState<VideoFormatOption>("Vertical 9:16");
  const [requestAdditionalFormats, setRequestAdditionalFormats] = useState(false);
  const [language, setLanguage] = useState<VideoLanguageOption>(
    clientProfile.preferredLanguage || "English"
  );

  // Step 2 state
  const [assets, setAssets] = useState<ProjectAsset[]>([]);
  const [referenceLink, setReferenceLink] = useState("");

  // Step 3 state
  const [projectName, setProjectName] = useState(
    referenceTitle ? `${referenceTitle.split("—")[0].trim()} Style Ad` : ""
  );
  const [businessName, setBusinessName] = useState(clientProfile.businessName || "");
  const [websiteOrSocial, setWebsiteOrSocial] = useState(clientProfile.website || "");
  const [ideaDescription, setIdeaDescription] = useState(
    referenceTitle
      ? `Create a video inspired by "${referenceTitle}" tailored to our brand.`
      : ""
  );
  const [noScriptNeedCreation, setNoScriptNeedCreation] = useState(true);
  const [storylineOrScript, setStorylineOrScript] = useState("");
  const [keySellingPoints, setKeySellingPoints] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [callToAction, setCallToAction] = useState("");
  const [creativeStyle, setCreativeStyle] = useState<CreativeStyleOption>(initialStyle);
  const [musicOption, setMusicOption] = useState<MusicOption>("Choose for Me");
  const [voiceoverOption, setVoiceoverOption] =
    useState<VoiceoverOption>("Choose for Me");
  const [specialInstructions, setSpecialInstructions] = useState("");

  const selectedPackage = useMemo(
    () => pricing.find((p) => p.id === packageId) || pricing[1],
    [pricing, packageId]
  );

  const buildInput = (asDraft: boolean) => ({
    projectName: projectName.trim() || `${category} Project`,
    businessName: businessName.trim() || clientProfile.businessName,
    category,
    packageId,
    format,
    requestAdditionalFormats,
    language,
    websiteOrSocial: websiteOrSocial.trim(),
    ideaDescription:
      ideaDescription.trim() ||
      `Create a ${selectedPackage.durationSeconds}-second ${category.toLowerCase()} for ${
        businessName.trim() || "our business"
      }.`,
    noScriptNeedCreation,
    storylineOrScript: storylineOrScript.trim(),
    keySellingPoints: keySellingPoints.trim(),
    targetAudience: targetAudience.trim(),
    callToAction: callToAction.trim(),
    creativeStyle,
    musicOption,
    voiceoverOption,
    specialInstructions: specialInstructions.trim(),
    referenceLink: referenceLink.trim(),
    assets,
    asDraft,
  });

  const handleSaveDraft = () => {
    createProject(buildInput(true));
    router.push("/dashboard/projects");
  };

  const goNext = () => {
    setValidationError(null);
    if (step === 3) {
      if (!projectName.trim()) {
        setValidationError("Please give your project a name before reviewing.");
        return;
      }
      if (!businessName.trim()) {
        setValidationError("Please enter your business or brand name.");
        return;
      }
      if (!ideaDescription.trim()) {
        setValidationError(
          "Please describe your idea in one or two sentences so our team knows what to create."
        );
        return;
      }
    }
    setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSimulateOrder = async () => {
    const project = createProject(buildInput(false));
    await paymentService.simulateDemoCheckout({
      orderNumber: project.orderNumber,
      packageId: project.packageId,
      amountUsd: project.priceUsd,
    });
    setSubmittedProject(project);
  };

  if (submittedProject) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-black/10 bg-white p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FBF6EC] text-[#7B5D2E]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#7B5D2E]">
          Demo Order Confirmed
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#111214] sm:text-3xl">
          Your demo project has been created.
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          Order <strong className="text-[#111214]">{submittedProject.orderNumber}</strong> is now live across the Client, Production Studio, and Owner demo workspaces.
        </p>

        <div className="mt-7 rounded-xl border border-black/10 bg-[#F7F7F5] p-5 text-left text-sm">
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-zinc-500">Project</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">
                {submittedProject.projectName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Duration & Total</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">
                {submittedProject.durationSeconds}s — ${submittedProject.priceUsd} USD
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Category</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">
                {submittedProject.category}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Status</dt>
              <dd className="mt-0.5 font-medium text-[#111214]">
                {submittedProject.status}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            href={`/dashboard/projects/${submittedProject.id}`}
            variant="primary-dark"
            size="lg"
          >
            View Project
          </Button>
          <Button href="/dashboard" variant="secondary-light" size="lg">
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Progress Indicator */}
      <div className="rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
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

          <button
            type="button"
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>
        </div>
      </div>

      {/* STEP 1 — Choose Your Video */}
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
                      ? "border-[#111214] bg-[#111214] text-white shadow-sm"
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

          {/* Video Length */}
          <div>
            <h3 className="text-sm font-semibold text-[#111214]">Video length</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {pricing.map((pkg) => {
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

          {/* Video Format & Language */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-[#111214]">Video format</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {FORMATS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      format === fmt
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-[#111214] hover:border-black/30"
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
                <span>Request additional aspect ratios for production review</span>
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
                    className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      language === lang
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-[#111214] hover:border-black/30"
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

      {/* STEP 2 — Upload Your Files */}
      {step === 2 && (
        <div className="space-y-6 rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
                Step 2 of 4
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111214]">
                Show us what you have.
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                Add photos, clips, logos, or a voice note — or continue with just your idea.
              </p>
            </div>
          </div>

          <AssetUploader
            assets={assets}
            referenceLink={referenceLink}
            onChangeAssets={setAssets}
            onChangeReferenceLink={setReferenceLink}
          />
        </div>
      )}

      {/* STEP 3 — Tell Us Your Idea */}
      {step === 3 && (
        <div className="space-y-6 rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
                Step 3 of 4
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111214]">
                What&apos;s your vision?
              </h2>
            </div>

            {clientProfile.brandKit.brandToneNotes && (
              <button
                type="button"
                onClick={() => {
                  setSpecialInstructions((prev) =>
                    prev
                      ? prev
                      : `Brand Kit: ${clientProfile.brandKit.brandToneNotes} (Colors: ${clientProfile.brandKit.primaryColor}, ${clientProfile.brandKit.secondaryColor})`
                  );
                  pushToast({ title: "Saved Brand Kit applied to brief" });
                }}
                className="rounded-full border border-black/15 bg-[#F7F7F5] px-3.5 py-1.5 text-xs font-medium text-[#111214] hover:bg-zinc-200/70 cursor-pointer"
              >
                Apply Saved Brand Kit
              </button>
            )}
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
                className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214] focus:border-[#111214] focus:outline-none"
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
                className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214] focus:border-[#111214] focus:outline-none"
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
              className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F7F7F5] px-3.5 py-2.5 text-sm text-[#111214] focus:border-[#111214] focus:outline-none"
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

          {/* Creative Style */}
          <div>
            <span className="block text-xs font-semibold text-zinc-700">Creative style</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCreativeStyle(st)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    creativeStyle === st
                      ? "border-[#111214] bg-[#111214] text-white"
                      : "border-black/10 bg-[#F7F7F5] text-zinc-700 hover:border-black/30"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Music & Voiceover */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold text-zinc-700">Music</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {MUSIC_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMusicOption(m)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      musicOption === m
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-zinc-700 hover:border-black/30"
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
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      voiceoverOption === v
                        ? "border-[#111214] bg-[#111214] text-white"
                        : "border-black/10 bg-[#F7F7F5] text-zinc-700 hover:border-black/30"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Collapsible Optional Creative Details */}
          <div className="rounded-xl border border-black/10">
            <button
              type="button"
              onClick={() => setShowAdvancedBrief((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[#111214] cursor-pointer"
            >
              <span>Optional details (script, audience, website, call to action)</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  showAdvancedBrief ? "rotate-180" : ""
                }`}
              />
            </button>

            {showAdvancedBrief && (
              <div className="space-y-4 border-t border-black/10 p-4">
                <div>
                  <label htmlFor="wiz-web" className="block text-xs font-medium text-zinc-600">
                    Website or social media link
                  </label>
                  <input
                    id="wiz-web"
                    type="text"
                    value={websiteOrSocial}
                    onChange={(e) => setWebsiteOrSocial(e.target.value)}
                    placeholder="https://yourbrand.com or @handle"
                    className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                  />
                </div>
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
                      placeholder="Paste your script or scene breakdown"
                      className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                    />
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="wiz-usp" className="block text-xs font-medium text-zinc-600">
                      Key selling points
                    </label>
                    <input
                      id="wiz-usp"
                      type="text"
                      value={keySellingPoints}
                      onChange={(e) => setKeySellingPoints(e.target.value)}
                      placeholder="e.g., 48-hour delivery, handcrafted materials"
                      className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                    />
                  </div>
                  <div>
                    <label htmlFor="wiz-aud" className="block text-xs font-medium text-zinc-600">
                      Target audience
                    </label>
                    <input
                      id="wiz-aud"
                      type="text"
                      value={targetAudience}
                      onChange={(e) => setTargetAudience(e.target.value)}
                      placeholder="e.g., Luxury homeowners, skincare buyers"
                      className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                    />
                  </div>
                </div>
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
                      placeholder="Anything else to keep in mind"
                      className="mt-1 w-full rounded-lg border border-black/10 bg-[#F7F7F5] px-3 py-2 text-sm text-[#111214]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {validationError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {validationError}
            </p>
          )}
        </div>
      )}

      {/* STEP 4 — Review & Demo Checkout */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
              Step 4 of 4
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#111214]">
              Review your order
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
                  <p className="text-xs font-medium text-zinc-500">Video Specifications</p>
                  <p className="mt-1 text-sm font-semibold text-[#111214]">
                    {category} · {selectedPackage.durationSeconds} seconds · {format}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-600">
                    Style: {creativeStyle} · Language: {language}
                    {requestAdditionalFormats ? " · Additional formats requested" : ""}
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
                  <p className="text-xs font-medium text-zinc-500">Selected Materials</p>
                  <p className="mt-1 text-sm font-semibold text-[#111214]">
                    {assets.length} local file{assets.length === 1 ? "" : "s"} selected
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
                <span className="text-sm font-semibold text-[#111214]">Total Price</span>
                <span className="text-2xl font-semibold text-[#111214]">
                  ${selectedPackage.priceUsd} USD
                </span>
              </div>
            </div>

            {!checkoutOpen ? (
              <div className="mt-6 flex justify-end">
                <Button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  variant="primary-dark"
                  size="lg"
                >
                  Continue to Payment
                </Button>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-[#D6B98C]/60 bg-[#FBF6EC]/60 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7B5D2E]">
                      Demo Checkout Preview
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[#111214]">
                      Payment integration placeholder — no charge will be made
                    </h3>
                  </div>
                  <Lock className="h-4 w-4 text-[#7B5D2E]" />
                </div>

                <p className="mt-2 text-xs text-zinc-600">
                  In production, Stripe Checkout will securely process Credit/Debit Card, Apple Pay, and Google Pay. No card details are collected in demo mode.
                </p>

                {/* Non-interactive payment method previews */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[
                    "Credit or Debit Card (Future Stripe)",
                    "Apple Pay (Future Stripe)",
                    "Google Pay (Future Stripe)",
                  ].map((label) => (
                    <div
                      key={label}
                      aria-disabled="true"
                      className="rounded-xl border border-black/10 bg-white/80 px-3.5 py-2.5 text-xs font-medium text-zinc-500"
                    >
                      {label}
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#111214]">
                    Demo Order Total: ${selectedPackage.priceUsd} USD
                  </span>
                  <Button
                    type="button"
                    onClick={handleSimulateOrder}
                    variant="primary-dark"
                    size="lg"
                  >
                    Simulate Order Submission
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer Navigation Controls */}
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="secondary-light"
          disabled={step === 1}
          onClick={() => {
            setValidationError(null);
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
