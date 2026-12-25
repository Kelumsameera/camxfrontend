export const DEFAULT_API_BASE = "http://localhost:5000";

export function normalizeApiBase(rawBase?: string): string {
  const value = (rawBase || process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE || DEFAULT_API_BASE).trim();
  return value.replace(/\/+$/, "").replace(/\/api$/, "");
}

// Browsers call this site, which passes /api on (see proxy.ts). Server code calls the API directly.
export function apiUrl(path: string, rawBase?: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return typeof window !== "undefined" && !rawBase ? normalizedPath : `${normalizeApiBase(rawBase)}${normalizedPath}`;
}

// The session travels in an HttpOnly cookie and axios adds the CSRF header, so there is nothing secret to attach here.
export const buildApiHeaders = (extraHeaders: Record<string, string> = {}): Record<string, string> => ({ "Content-Type": "application/json", ...extraHeaders });
