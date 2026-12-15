export type UserRole = "client" | "admin" | "producer";

export type CustomerTier = "registered" | "paid" | "monthly";

export type OrderStatus =
  | "submitted"
  | "in_production"
  | "ready_for_review"
  | "revision_requested"
  | "completed"
  | "cancelled";

export type PaymentStatus = "unpaid" | "pending" | "paid" | "monthly_plan";

export type RevisionStatus = "open" | "in_progress" | "resolved";

export type PackageId = "30s" | "45s" | "60s";

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  business_name: string;
  website: string;
  preferred_language: string;
  role: UserRole;
  customer_tier: CustomerTier;
  marketing_consent: boolean;
  marketing_consent_updated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  order_number: string;
  client_id: string;
  assigned_producer_id: string | null;
  project_name: string;
  business_name: string;
  category: string;
  package_id: PackageId;
  duration_seconds: number;
  price_usd: number;
  format: string;
  request_additional_formats: boolean;
  language: string;
  idea_description: string;
  no_script_need_creation: boolean;
  storyline_or_script: string;
  creative_style: string;
  music_option: string;
  voiceover_option: string;
  call_to_action: string;
  special_instructions: string;
  reference_link: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  revisions_used: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface OrderAssetRow {
  id: string;
  order_id: string;
  uploader_id: string;
  category: "photos" | "videos" | "logo" | "voice" | "reference";
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  created_at: string;
}

export interface OrderDeliverableRow {
  id: string;
  order_id: string;
  uploaded_by: string;
  version_number: number;
  delivery_type: "upload" | "drive_link";
  storage_path: string | null;
  external_url: string | null;
  file_name: string;
  notes: string;
  is_final: boolean;
  created_at: string;
}

export interface OrderRevisionRow {
  id: string;
  order_id: string;
  client_id: string;
  feedback: string;
  timestamp_code: string;
  status: RevisionStatus;
  admin_notes: string;
  created_at: string;
  resolved_at: string | null;
}

export interface NotificationRow {
  id: string;
  recipient_id: string;
  order_id: string | null;
  title: string;
  body: string;
  read: boolean;
  created_at: string;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "warning";
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  submitted: "Submitted",
  in_production: "In Production",
  ready_for_review: "Ready for Review",
  revision_requested: "Revision Requested",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  pending: "Pending",
  paid: "Paid",
  monthly_plan: "Monthly Plan",
};

export const CUSTOMER_TIER_LABELS: Record<CustomerTier, string> = {
  registered: "Registered",
  paid: "Paid",
  monthly: "Monthly",
};

export const REVISION_STATUS_LABELS: Record<RevisionStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
};
