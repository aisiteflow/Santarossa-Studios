"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_PRICING_PACKAGES } from "@/config/pricing";
import { SEED_CLIENTS, SEED_CLIENT_PROFILE, SEED_NOTIFICATIONS, SEED_PROJECTS } from "@/data/seed";
import type {
  BrandKit,
  ClientProfile,
  DemoClientRecord,
  DemoNotification,
  DemoRole,
  DurationPackageId,
  PaymentStatus,
  PricingPackage,
  Project,
  ProjectStatus,
  ToastItem,
  VideoVersion,
} from "@/types/platform";

const STORAGE_KEY = "santarossa_demo_state_v1";

interface PersistedDemoState {
  projects: Project[];
  pricing: PricingPackage[];
  clientProfile: ClientProfile;
  clients: DemoClientRecord[];
  notifications: DemoNotification[];
  activeRole: DemoRole;
  emptyClientPreview: boolean;
}

interface NewProjectInput {
  projectName: string;
  businessName: string;
  category: Project["category"];
  packageId: DurationPackageId;
  format: Project["format"];
  requestAdditionalFormats: boolean;
  language: Project["language"];
  websiteOrSocial: string;
  ideaDescription: string;
  noScriptNeedCreation: boolean;
  storylineOrScript: string;
  keySellingPoints: string;
  targetAudience: string;
  callToAction: string;
  creativeStyle: Project["creativeStyle"];
  musicOption: Project["musicOption"];
  voiceoverOption: Project["voiceoverOption"];
  specialInstructions: string;
  referenceLink: string;
  assets: Project["assets"];
  asDraft?: boolean;
}

interface DemoStoreContextValue {
  hydrated: boolean;
  projects: Project[];
  pricing: PricingPackage[];
  clientProfile: ClientProfile;
  clients: DemoClientRecord[];
  notifications: DemoNotification[];
  activeRole: DemoRole;
  emptyClientPreview: boolean;
  toasts: ToastItem[];
  setActiveRole: (role: DemoRole) => void;
  setEmptyClientPreview: (enabled: boolean) => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  createProject: (input: NewProjectInput) => Project;
  updateDraftAndSubmit: (projectId: string, patch?: Partial<Project>) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  updatePaymentStatus: (projectId: string, paymentStatus: PaymentStatus) => void;
  submitVideoVersion: (params: {
    projectId: string;
    notes: string;
    staticVideoUrl?: string;
    sessionKey?: string;
    posterUrl?: string;
    fileName?: string;
    markCompleted?: boolean;
  }) => void;
  submitRevisionRequest: (params: {
    projectId: string;
    feedback: string;
    timestampCode?: string;
    attachmentName?: string;
    attachmentSessionKey?: string;
  }) => void;
  approveProjectVideo: (projectId: string) => void;
  addProjectMessage: (params: {
    projectId: string;
    senderRole: "client" | "production";
    body: string;
    attachmentName?: string;
    attachmentSessionKey?: string;
  }) => void;
  addInternalNote: (params: { projectId: string; authorName: string; body: string }) => void;
  updatePricing: (prices: Record<DurationPackageId, number>) => void;
  resetPricing: () => void;
  updateClientProfile: (patch: Partial<ClientProfile>) => void;
  updateBrandKit: (patch: Partial<BrandKit>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (audience?: DemoNotification["audience"]) => void;
  resetDemo: () => void;
}

const DemoStoreContext = createContext<DemoStoreContextValue | null>(null);

function getDefaultState(): PersistedDemoState {
  return {
    projects: SEED_PROJECTS,
    pricing: DEFAULT_PRICING_PACKAGES,
    clientProfile: SEED_CLIENT_PROFILE,
    clients: SEED_CLIENTS,
    notifications: SEED_NOTIFICATIONS,
    activeRole: "client",
    emptyClientPreview: false,
  };
}

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedDemoState>(getDefaultState);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedDemoState>;
          setState((prev) => ({
            ...prev,
            projects: Array.isArray(parsed.projects) ? parsed.projects : prev.projects,
            pricing: Array.isArray(parsed.pricing) ? parsed.pricing : prev.pricing,
            clientProfile: parsed.clientProfile ? parsed.clientProfile : prev.clientProfile,
            clients: Array.isArray(parsed.clients) ? parsed.clients : prev.clients,
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : prev.notifications,
            activeRole: parsed.activeRole || prev.activeRole,
            emptyClientPreview: Boolean(parsed.emptyClientPreview),
          }));
        }
      } catch {
        // Ignore malformed demo state and fall back to seed
      } finally {
        setHydrated(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in restricted browsers
    }
  }, [state, hydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const setActiveRole = useCallback((role: DemoRole) => {
    setState((prev) => ({ ...prev, activeRole: role }));
  }, []);

  const setEmptyClientPreview = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, emptyClientPreview: enabled }));
  }, []);

  const createProject = useCallback(
    (input: NewProjectInput): Project => {
      const now = new Date().toISOString();
      const pkg = state.pricing.find((p) => p.id === input.packageId) || state.pricing[1];
      const nextNum = 107 + state.projects.length;
      const orderNumber = `SR-2026-${nextNum}`;
      const id = `proj-${Date.now()}`;
      const isDraft = Boolean(input.asDraft);
      const firstPhotoAsset = input.assets.find((a) => a.category === "photos");

      const newProject: Project = {
        id,
        orderNumber,
        clientId: state.clientProfile.id,
        clientName: state.clientProfile.fullName,
        businessName: input.businessName || state.clientProfile.businessName,
        projectName: input.projectName || "Untitled Video Project",
        category: input.category,
        packageId: pkg.id,
        durationSeconds: pkg.durationSeconds,
        priceUsd: pkg.priceUsd,
        format: input.format,
        requestAdditionalFormats: input.requestAdditionalFormats,
        language: input.language,
        websiteOrSocial: input.websiteOrSocial,
        ideaDescription: input.ideaDescription,
        noScriptNeedCreation: input.noScriptNeedCreation,
        storylineOrScript: input.storylineOrScript,
        keySellingPoints: input.keySellingPoints,
        targetAudience: input.targetAudience,
        callToAction: input.callToAction,
        creativeStyle: input.creativeStyle,
        musicOption: input.musicOption,
        voiceoverOption: input.voiceoverOption,
        specialInstructions: input.specialInstructions,
        referenceLink: input.referenceLink,
        assets: input.assets,
        status: isDraft ? "Draft" : "Submitted",
        paymentStatus: isDraft ? "Unpaid (Draft)" : "Paid (Demo)",
        versions: [],
        revisions: [],
        messages: isDraft
          ? []
          : [
              {
                id: `msg-${Date.now()}`,
                senderRole: "production",
                senderName: "Santarossa Production",
                body: `Order ${orderNumber} received. Our creative team is reviewing your brief and materials.`,
                createdAt: now,
                readByClient: false,
                readByStudio: true,
              },
            ],
        internalNotes: [],
        thumbnailUrl: firstPhotoAsset?.staticPreviewUrl || "/posters/real-estate-sold-48h.jpg",
        createdAt: now,
        updatedAt: now,
        isDemoSample: false,
      };

      const newNotifs: DemoNotification[] = isDraft
        ? []
        : [
            {
              id: `notif-c-${Date.now()}`,
              projectId: id,
              audience: "client",
              title: "Your project has been received.",
              body: `${newProject.projectName} (${orderNumber}) is queued for creative preparation.`,
              createdAt: now,
              read: false,
            },
            {
              id: `notif-p-${Date.now() + 1}`,
              projectId: id,
              audience: "production",
              title: "New client order submitted.",
              body: `${newProject.businessName} submitted ${newProject.projectName} (${pkg.durationLabel}).`,
              createdAt: now,
              read: false,
            },
          ];

      setState((prev) => ({
        ...prev,
        emptyClientPreview: false,
        projects: [newProject, ...prev.projects],
        notifications: [...newNotifs, ...prev.notifications],
      }));

      pushToast({
        title: isDraft ? "Draft saved" : "Demo order submitted",
        description: isDraft
          ? `${newProject.projectName} saved to My Projects.`
          : `${orderNumber} is now visible in Client, Studio, and Owner dashboards.`,
        variant: "success",
      });

      return newProject;
    },
    [state.pricing, state.projects.length, state.clientProfile, pushToast]
  );

  const updateDraftAndSubmit = useCallback(
    (projectId: string, patch?: Partial<Project>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === projectId);
        if (!target) return prev;
        const updatedProjects = prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                ...patch,
                status: "Submitted" as ProjectStatus,
                paymentStatus: "Paid (Demo)" as PaymentStatus,
                updatedAt: now,
              }
            : p
        );
        const notif: DemoNotification = {
          id: `notif-${Date.now()}`,
          projectId,
          audience: "client",
          title: "Your project has been received.",
          body: `${target.projectName} (${target.orderNumber}) has been submitted.`,
          createdAt: now,
          read: false,
        };
        return {
          ...prev,
          projects: updatedProjects,
          notifications: [notif, ...prev.notifications],
        };
      });
      pushToast({ title: "Demo order submitted", variant: "success" });
    },
    [pushToast]
  );

  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === projectId);
        if (!target) return prev;
        const projects = prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                status,
                updatedAt: now,
                completedAt: status === "Completed" ? p.completedAt || now : p.completedAt,
              }
            : p
        );
        let notif: DemoNotification | null = null;
        if (status === "In Production") {
          notif = {
            id: `notif-${Date.now()}`,
            projectId,
            audience: "client",
            title: "Your video is now in production.",
            body: `Our studio team has begun producing ${target.projectName}.`,
            createdAt: now,
            read: false,
          };
        } else if (status === "Completed") {
          notif = {
            id: `notif-${Date.now()}`,
            projectId,
            audience: "client",
            title: "Your final video is ready to download.",
            body: `${target.projectName} is marked completed.`,
            createdAt: now,
            read: false,
          };
        }
        return {
          ...prev,
          projects,
          notifications: notif ? [notif, ...prev.notifications] : prev.notifications,
        };
      });
      pushToast({ title: `Status updated to ${status}`, variant: "success" });
    },
    [pushToast]
  );

  const updatePaymentStatus = useCallback(
    (projectId: string, paymentStatus: PaymentStatus) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, paymentStatus, updatedAt: now } : p
        ),
      }));
      pushToast({ title: `Demo payment status: ${paymentStatus}`, variant: "success" });
    },
    [pushToast]
  );

  const submitVideoVersion = useCallback(
    ({
      projectId,
      notes,
      staticVideoUrl,
      sessionKey,
      posterUrl,
      fileName,
      markCompleted,
    }: {
      projectId: string;
      notes: string;
      staticVideoUrl?: string;
      sessionKey?: string;
      posterUrl?: string;
      fileName?: string;
      markCompleted?: boolean;
    }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === projectId);
        if (!target) return prev;
        const versionNumber = target.versions.length + 1;
        const newVersion: VideoVersion = {
          id: `ver-${Date.now()}`,
          versionNumber,
          label: markCompleted ? "Final Version" : `Version ${versionNumber}`,
          createdAt: now,
          notes: notes || (markCompleted ? "Final master delivery." : `Cut ${versionNumber} ready for review.`),
          staticVideoUrl,
          sessionKey,
          posterUrl: posterUrl || target.thumbnailUrl,
          fileName: fileName || `${target.projectName.replace(/\s+/g, "-")}-v${versionNumber}.mp4`,
          isFinal: Boolean(markCompleted),
        };
        const nextStatus: ProjectStatus = markCompleted ? "Completed" : "Ready for Review";
        const projects = prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                versions: [...p.versions, newVersion],
                revisions: p.revisions.map((r) => ({ ...r, status: "Addressed" as const })),
                status: nextStatus,
                thumbnailUrl: posterUrl || p.thumbnailUrl,
                updatedAt: now,
                completedAt: markCompleted ? now : p.completedAt,
              }
            : p
        );
        const notif: DemoNotification = {
          id: `notif-${Date.now()}`,
          projectId,
          audience: "client",
          title: markCompleted ? "Your final video is ready to download." : "Your preview is ready.",
          body: markCompleted
            ? `${target.projectName} final master is ready in Downloads.`
            : `${newVersion.label} for ${target.projectName} is ready for your review.`,
          createdAt: now,
          read: false,
        };
        return {
          ...prev,
          projects,
          notifications: [notif, ...prev.notifications],
        };
      });
      pushToast({
        title: markCompleted ? "Final video delivered" : "Preview submitted for review",
        variant: "success",
      });
    },
    [pushToast]
  );

  const submitRevisionRequest = useCallback(
    ({
      projectId,
      feedback,
      timestampCode,
      attachmentName,
      attachmentSessionKey,
    }: {
      projectId: string;
      feedback: string;
      timestampCode?: string;
      attachmentName?: string;
      attachmentSessionKey?: string;
    }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === projectId);
        if (!target) return prev;
        const latestVersion = target.versions[target.versions.length - 1];
        const revId = `rev-${Date.now()}`;
        const projects = prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                status: "Revision Requested" as ProjectStatus,
                updatedAt: now,
                revisions: [
                  ...p.revisions,
                  {
                    id: revId,
                    versionId: latestVersion?.id || "v1",
                    feedback,
                    timestampCode: timestampCode?.trim() || undefined,
                    attachmentName,
                    attachmentSessionKey,
                    createdAt: now,
                    status: "Open" as const,
                  },
                ],
                messages: [
                  ...p.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderRole: "client" as const,
                    senderName: p.clientName,
                    body: timestampCode ? `[At ${timestampCode}] ${feedback}` : feedback,
                    attachmentName,
                    attachmentSessionKey,
                    createdAt: now,
                    readByClient: true,
                    readByStudio: false,
                  },
                ],
              }
            : p
        );
        const notifs: DemoNotification[] = [
          {
            id: `notif-c-${Date.now()}`,
            projectId,
            audience: "client",
            title: "A new revision has been submitted.",
            body: `Your feedback for ${target.projectName} was sent to our production team.`,
            createdAt: now,
            read: false,
          },
          {
            id: `notif-p-${Date.now() + 1}`,
            projectId,
            audience: "production",
            title: "Revision requested by client.",
            body: `${target.projectName} (${target.orderNumber}) needs updates.`,
            createdAt: now,
            read: false,
          },
        ];
        return {
          ...prev,
          projects,
          notifications: [...notifs, ...prev.notifications],
        };
      });
      pushToast({ title: "Revision request submitted", variant: "success" });
    },
    [pushToast]
  );

  const approveProjectVideo = useCallback(
    (projectId: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === projectId);
        if (!target) return prev;
        const lastIdx = target.versions.length - 1;
        const projects = prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                status: "Completed" as ProjectStatus,
                completedAt: now,
                updatedAt: now,
                versions: p.versions.map((v, idx) =>
                  idx === lastIdx ? { ...v, isFinal: true, label: "Final Version" } : v
                ),
              }
            : p
        );
        const notifs: DemoNotification[] = [
          {
            id: `notif-c-${Date.now()}`,
            projectId,
            audience: "client",
            title: "Your final video is ready to download.",
            body: `You approved ${target.projectName}. Your final video is available now.`,
            createdAt: now,
            read: false,
          },
          {
            id: `notif-p-${Date.now() + 1}`,
            projectId,
            audience: "production",
            title: "Client approved final cut.",
            body: `${target.projectName} (${target.orderNumber}) is now completed.`,
            createdAt: now,
            read: false,
          },
        ];
        return {
          ...prev,
          projects,
          notifications: [...notifs, ...prev.notifications],
        };
      });
      pushToast({
        title: "Video approved",
        description: "Final download unlocked in your project and Downloads library.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const addProjectMessage = useCallback(
    ({
      projectId,
      senderRole,
      body,
      attachmentName,
      attachmentSessionKey,
    }: {
      projectId: string;
      senderRole: "client" | "production";
      body: string;
      attachmentName?: string;
      attachmentSessionKey?: string;
    }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.projects.find((p) => p.id === projectId);
        if (!target) return prev;
        const projects = prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                updatedAt: now,
                messages: [
                  ...p.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderRole,
                    senderName: senderRole === "client" ? p.clientName : "Santarossa Production",
                    body,
                    attachmentName,
                    attachmentSessionKey,
                    createdAt: now,
                    readByClient: senderRole === "client",
                    readByStudio: senderRole === "production",
                  },
                ],
              }
            : p
        );
        const notif: DemoNotification = {
          id: `notif-${Date.now()}`,
          projectId,
          audience: senderRole === "production" ? "client" : "production",
          title: senderRole === "production" ? "New message from Studio." : "Client sent a message.",
          body: `${target.projectName}: ${body.slice(0, 72)}`,
          createdAt: now,
          read: false,
        };
        return {
          ...prev,
          projects,
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    []
  );

  const addInternalNote = useCallback(
    ({ projectId, authorName, body }: { projectId: string; authorName: string; body: string }) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                internalNotes: [
                  ...p.internalNotes,
                  { id: `note-${Date.now()}`, authorName, body, createdAt: now },
                ],
              }
            : p
        ),
      }));
      pushToast({ title: "Internal production note saved" });
    },
    [pushToast]
  );

  const updatePricing = useCallback(
    (prices: Record<DurationPackageId, number>) => {
      setState((prev) => ({
        ...prev,
        pricing: prev.pricing.map((pkg) => ({
          ...pkg,
          priceUsd: Math.max(1, Number(prices[pkg.id]) || pkg.priceUsd),
        })),
      }));
      pushToast({
        title: "Centralized demo pricing updated",
        description: "Updated across public pricing and new order flow.",
        variant: "success",
      });
    },
    [pushToast]
  );

  const resetPricing = useCallback(() => {
    setState((prev) => ({ ...prev, pricing: DEFAULT_PRICING_PACKAGES }));
    pushToast({ title: "Pricing restored to $90 / $109 / $139" });
  }, [pushToast]);

  const updateClientProfile = useCallback(
    (patch: Partial<ClientProfile>) => {
      setState((prev) => ({
        ...prev,
        clientProfile: { ...prev.clientProfile, ...patch },
      }));
      pushToast({ title: "Profile settings saved (demo)", variant: "success" });
    },
    [pushToast]
  );

  const updateBrandKit = useCallback(
    (patch: Partial<BrandKit>) => {
      setState((prev) => ({
        ...prev,
        clientProfile: {
          ...prev.clientProfile,
          brandKit: { ...prev.clientProfile.brandKit, ...patch },
        },
      }));
      pushToast({ title: "Brand kit updated (demo)", variant: "success" });
    },
    [pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback((audience?: DemoNotification["audience"]) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !audience || n.audience === audience ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const resetDemo = useCallback(() => {
    const fresh = getDefaultState();
    setState(fresh);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    }
    pushToast({
      title: "Demo environment reset",
      description: "Sample projects, pricing, and notifications restored.",
      variant: "success",
    });
  }, [pushToast]);

  const value = useMemo<DemoStoreContextValue>(
    () => ({
      hydrated,
      projects: state.projects,
      pricing: state.pricing,
      clientProfile: state.clientProfile,
      clients: state.clients,
      notifications: state.notifications,
      activeRole: state.activeRole,
      emptyClientPreview: state.emptyClientPreview,
      toasts,
      setActiveRole,
      setEmptyClientPreview,
      pushToast,
      dismissToast,
      createProject,
      updateDraftAndSubmit,
      updateProjectStatus,
      updatePaymentStatus,
      submitVideoVersion,
      submitRevisionRequest,
      approveProjectVideo,
      addProjectMessage,
      addInternalNote,
      updatePricing,
      resetPricing,
      updateClientProfile,
      updateBrandKit,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemo,
    }),
    [
      hydrated,
      state,
      toasts,
      setActiveRole,
      setEmptyClientPreview,
      pushToast,
      dismissToast,
      createProject,
      updateDraftAndSubmit,
      updateProjectStatus,
      updatePaymentStatus,
      submitVideoVersion,
      submitRevisionRequest,
      approveProjectVideo,
      addProjectMessage,
      addInternalNote,
      updatePricing,
      resetPricing,
      updateClientProfile,
      updateBrandKit,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemo,
    ]
  );

  return <DemoStoreContext.Provider value={value}>{children}</DemoStoreContext.Provider>;
}

export function useDemoStore() {
  const ctx = useContext(DemoStoreContext);
  if (!ctx) {
    throw new Error("useDemoStore must be used inside DemoStoreProvider");
  }
  return ctx;
}
