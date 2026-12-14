export type DemoRole = "client" | "owner" | "production";

export type ProjectStatus =
  | "Draft"
  | "Submitted"
  | "Awaiting Payment"
  | "In Production"
  | "Ready for Review"
  | "Revision Requested"
  | "Completed";

export type PaymentStatus = "Paid (Demo)" | "Pending (Demo)" | "Unpaid (Draft)";

export type DurationPackageId = "30s" | "45s" | "60s";

export interface PricingPackage {
  id: DurationPackageId;
  tierName: string;
  durationSeconds: number;
  durationLabel: string;
  priceUsd: number;
  tagline: string;
  recommended: boolean;
  recommendedLabel?: string;
  ctaLabel: string;
  features: string[];
}

export type WizardCategory =
  | "Product Commercial"
  | "Real Estate Walkthrough"
  | "Automotive Ad"
  | "Restaurant Ad"
  | "AI UGC Video"
  | "Business Promotion"
  | "Something Else";

export type VideoFormatOption = "Vertical 9:16" | "Landscape 16:9" | "Square 1:1";

export type VideoLanguageOption =
  | "English"
  | "Spanish"
  | "French"
  | "Arabic"
  | "Other";

export type CreativeStyleOption =
  | "Cinematic"
  | "Luxury"
  | "Modern"
  | "Emotional"
  | "Energetic"
  | "Minimal"
  | "UGC"
  | "Surprise Me";

export type MusicOption =
  | "Cinematic"
  | "Upbeat"
  | "Luxury"
  | "Emotional"
  | "No Music"
  | "Choose for Me";

export type VoiceoverOption =
  | "Male"
  | "Female"
  | "My Own Recording"
  | "No Voiceover"
  | "Choose for Me";

export type AssetCategory =
  | "photos"
  | "videos"
  | "logo"
  | "voice"
  | "reference";

export interface ProjectAsset {
  id: string;
  category: AssetCategory;
  name: string;
  sizeBytes: number;
  mimeType: string;
  orderIndex: number;
  /** Session-only key into in-memory ObjectURL registry; never persisted across refresh */
  sessionKey?: string;
  /** Optional static public URL for demo sample assets */
  staticPreviewUrl?: string;
  isDemoSample?: boolean;
  addedAt: string;
}

export interface VideoVersion {
  id: string;
  versionNumber: number;
  label: string;
  createdAt: string;
  notes: string;
  /** Static /public/*.mp4 path when using a studio sample */
  staticVideoUrl?: string;
  /** Session-only key when studio picks a local file from disk */
  sessionKey?: string;
  posterUrl?: string;
  fileName?: string;
  isFinal: boolean;
}

export interface RevisionRequest {
  id: string;
  versionId: string;
  feedback: string;
  timestampCode?: string;
  attachmentName?: string;
  attachmentSessionKey?: string;
  createdAt: string;
  status: "Open" | "Addressed";
}

export interface ProjectMessage {
  id: string;
  senderRole: "client" | "production";
  senderName: string;
  body: string;
  attachmentName?: string;
  attachmentSessionKey?: string;
  createdAt: string;
  readByClient: boolean;
  readByStudio: boolean;
}

export interface InternalNote {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface Project {
  id: string;
  orderNumber: string;
  clientId: string;
  clientName: string;
  businessName: string;
  projectName: string;
  category: WizardCategory;
  packageId: DurationPackageId;
  durationSeconds: number;
  priceUsd: number;
  format: VideoFormatOption;
  requestAdditionalFormats: boolean;
  language: VideoLanguageOption;
  websiteOrSocial: string;
  ideaDescription: string;
  noScriptNeedCreation: boolean;
  storylineOrScript: string;
  keySellingPoints: string;
  targetAudience: string;
  callToAction: string;
  creativeStyle: CreativeStyleOption;
  musicOption: MusicOption;
  voiceoverOption: VoiceoverOption;
  specialInstructions: string;
  referenceLink: string;
  assets: ProjectAsset[];
  status: ProjectStatus;
  paymentStatus: PaymentStatus;
  versions: VideoVersion[];
  revisions: RevisionRequest[];
  messages: ProjectMessage[];
  internalNotes: InternalNote[];
  thumbnailUrl?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  isDemoSample?: boolean;
}

export interface BrandKit {
  brandLogoName?: string;
  brandLogoSessionKey?: string;
  primaryColor: string;
  secondaryColor: string;
  brandToneNotes: string;
}

export interface ClientProfile {
  id: string;
  fullName: string;
  businessName: string;
  email: string;
  website: string;
  preferredLanguage: VideoLanguageOption;
  notifications: {
    statusUpdates: boolean;
    previewReady: boolean;
    messageAlerts: boolean;
  };
  brandKit: BrandKit;
}

export interface DemoClientRecord {
  id: string;
  fullName: string;
  businessName: string;
  email: string;
  website: string;
  joinedAt: string;
  isDemoSample: boolean;
}

export interface DemoNotification {
  id: string;
  projectId: string;
  audience: "client" | "production" | "owner";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "warning";
}
