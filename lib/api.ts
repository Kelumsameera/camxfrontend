export const DEFAULT_API_BASE = "http://localhost:5000";

export function normalizeApiBase(rawBase?: string): string {
  const value = (rawBase ?? process.env.NEXT_PUBLIC_API_BASE ?? DEFAULT_API_BASE).trim();

  if (!value) {
    return DEFAULT_API_BASE;
  }

  return value.replace(/\/+$/, "").replace(/\/api$/, "");
}

export function apiUrl(path: string, rawBase?: string): string {
  const base = normalizeApiBase(rawBase ?? process.env.NEXT_PUBLIC_API_BASE);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${base}${normalizedPath}`;
}

export function buildApiHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extraHeaders,
  };

  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("CAMX_TOKEN");

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  return headers;
}
