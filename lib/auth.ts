import axios from "axios";
import { useSyncExternalStore } from "react";
import { apiUrl } from "./api";
import { userOf, type Profile } from "./session";

export type AuthUser = { name?: string; email?: string; role?: string; image?: string; phone?: string; permissions?: string[]; location?: string; mfaSetupRequired?: boolean };

// Only what the header and menus show. It grants nothing: the server checks the HttpOnly session cookie on every request.
const USER_KEY = "CAMX_USER";
const OLD_TOKEN_KEY = "CAMX_TOKEN"; // Earlier versions kept the login token here.
const changed = () => window.dispatchEvent(new Event("storage"));

let cache: { raw: string | null; user: AuthUser | null } = { raw: null, user: null };
export function readStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (raw !== cache.raw) {
    let user: AuthUser | null = null;
    try { user = raw ? (JSON.parse(raw) as AuthUser) : null; } catch { /* A damaged profile counts as signed out. */ }
    cache = { raw, user };
  }
  return cache.user;
}
export const isSignedIn = () => Boolean(readStoredUser());

export function saveUser(profile: Profile): void {
  window.localStorage.setItem(USER_KEY, JSON.stringify(userOf(profile)));
  changed();
}

// The cart is saved to the account, so a shared computer does not keep it after sign-out.
export function clearUser(everything = false): void {
  if (everything) for (const key of ["CAMX_CART", "CAMX_WISHLIST", "CAMX_BAG_MERGED", "CAMX_RECENT"]) window.localStorage.removeItem(key);
  window.localStorage.removeItem(USER_KEY);
  changed();
}

export function useUser(): AuthUser | null {
  return useSyncExternalStore((onChange) => { window.addEventListener("storage", onChange); return () => window.removeEventListener("storage", onChange); }, readStoredUser, () => null);
}

export const hasPermission = (user: AuthUser | null, permission: string) => Boolean(user?.permissions?.some((item) => item === "*" || item === permission));
export const isStaff = (user: AuthUser | null) => Boolean(user?.permissions?.length);

// Brings the stored name and role in line with the real session, for example after it ended elsewhere.
export async function refreshUser(): Promise<Profile | null> {
  window.localStorage.removeItem(OLD_TOKEN_KEY);
  if (!isSignedIn() && !document.cookie.includes("XSRF-TOKEN=")) return null;
  const { data } = await axios.get<{ user: Profile | null }>(apiUrl("/api/users/me"));
  if (data.user) saveUser(data.user); else if (isSignedIn()) clearUser();
  return data.user;
}

// Returns false when the server could not be reached, because then the session is still open.
export async function signOut(): Promise<boolean> {
  try { await axios.post(apiUrl("/api/users/logout")); }
  catch (error) { if (!axios.isAxiosError(error) || !error.response || error.response.status >= 500) return false; }
  clearUser(true);
  return true;
}
