/**
 * Future Backend Boundary: Private Object Storage (S3 / Cloudflare R2 / Supabase Storage)
 *
 * In demo mode, user-picked files stay strictly inside an in-memory ObjectURL map
 * for the active browser session. We NEVER claim files were uploaded to a server,
 * and we NEVER pretend blob URLs survive a browser refresh.
 */
const sessionObjectUrls = new Map<string, string>();

export function registerSessionFile(file: File): string {
  const key = `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  if (typeof window !== "undefined") {
    const objectUrl = URL.createObjectURL(file);
    sessionObjectUrls.set(key, objectUrl);
  }
  return key;
}

export function getSessionFileUrl(sessionKey?: string): string | undefined {
  if (!sessionKey) return undefined;
  return sessionObjectUrls.get(sessionKey);
}

export function revokeSessionFile(sessionKey?: string): void {
  if (!sessionKey) return;
  const url = sessionObjectUrls.get(sessionKey);
  if (url && typeof window !== "undefined") {
    URL.revokeObjectURL(url);
  }
  sessionObjectUrls.delete(sessionKey);
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? Math.round(val) : val.toFixed(1)} ${units[idx]}`;
}
