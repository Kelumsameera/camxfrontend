import { useSyncExternalStore } from "react";

export type AuthUser = {
  name?: string;
  email?: string;
  role?: string;
  image?: string;
  phone?: string;
  [key: string]: unknown;
};

const TOKEN_KEY = "CAMX_TOKEN";
const USER_KEY = "CAMX_USER";

export function readStoredToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(TOKEN_KEY);
}

export function readStoredUser<T = AuthUser>(): T | null {
  if (typeof window === "undefined") {
    return null;
  }

  const rawUser = window.localStorage.getItem(USER_KEY);

  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser) as T;
  } catch (error) {
    console.error("Failed to parse stored auth user:", error);
    clearAuthState();
    return null;
  }
}

export function saveAuthState(token: string, user?: Partial<AuthUser>): void {
  if (typeof window === "undefined") {
    return;
  }

  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  }

  if (user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  window.dispatchEvent(new Event("storage"));
}

export function clearAuthState(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("storage"));
}

export function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = readStoredToken();

  return token ? { ...extraHeaders, Authorization: `Bearer ${token}` } : extraHeaders;
}

let userCache: { raw: string | null; user: AuthUser | null } = { raw: null, user: null };
const readUserSnapshot = () => {
  const raw = window.localStorage.getItem(USER_KEY);
  if (raw !== userCache.raw) {
    let user: AuthUser | null = null;
    try { user = raw ? (JSON.parse(raw) as AuthUser) : null; } catch { /* A damaged profile counts as signed out. */ }
    userCache = { raw, user };
  }
  return userCache.user;
};

export function useUser(): AuthUser | null {
  return useSyncExternalStore((onChange) => { window.addEventListener("storage", onChange); return () => window.removeEventListener("storage", onChange); }, readUserSnapshot, () => null);
}

// The cart is saved to the account, so a shared computer does not keep it after sign-out.
export function signOut(): void {
  for (const key of ["CAMX_CART", "CAMX_WISHLIST", "CAMX_BAG_MERGED", "CAMX_RECENT"]) window.localStorage.removeItem(key);
  clearAuthState();
}
