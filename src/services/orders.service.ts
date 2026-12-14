import type { Project, ProjectStatus } from "@/types/platform";

/**
 * Future Backend Boundary: Orders Database & Real-Time Subscriptions
 * All read/write operations will migrate from DemoStoreContext + localStorage
 * to authenticated Postgres/Supabase queries with row-level security.
 */
export const ordersService = {
  getTimelineStageIndex(status: ProjectStatus): number {
    switch (status) {
      case "Draft":
      case "Awaiting Payment":
        return 0;
      case "Submitted":
        return 1;
      case "In Production":
        return 2;
      case "Ready for Review":
      case "Revision Requested":
        return 3;
      case "Completed":
        return 4;
      default:
        return 0;
    }
  },

  canDownloadFinal(project: Project): boolean {
    if (project.status !== "Completed") return false;
    const finalVersion = [...project.versions].reverse().find((v) => v.isFinal) || project.versions[project.versions.length - 1];
    return Boolean(finalVersion && (finalVersion.staticVideoUrl || finalVersion.sessionKey));
  },
};
