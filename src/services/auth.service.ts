import type { ClientProfile } from "@/types/platform";

/**
 * Future Backend Boundary: Authentication & RBAC
 * Replace demo sign-in/role-switching with Supabase Auth or NextAuth +
 * server-side role verification before granting access to /dashboard, /admin, or /studio.
 */
export interface AuthSession {
  authenticated: boolean;
  mode: "demo";
  userId: string;
  email: string;
  displayName: string;
}

export const authService = {
  async signInDemo(email: string, displayName = "Alex Mercer"): Promise<AuthSession> {
    // Never accept, validate, or persist real passwords in demo mode
    return {
      authenticated: true,
      mode: "demo",
      userId: "client-demo-alex",
      email: email || "alex@demo.santarossa.example",
      displayName,
    };
  },

  async signUpDemo(input: Pick<ClientProfile, "fullName" | "businessName" | "email">): Promise<AuthSession> {
    return {
      authenticated: true,
      mode: "demo",
      userId: "client-demo-alex",
      email: input.email || "alex@demo.santarossa.example",
      displayName: input.fullName || "Demo Client",
    };
  },

  async signOutDemo(): Promise<void> {
    // Future: clear HTTP-only session cookie via server endpoint
  },
};
