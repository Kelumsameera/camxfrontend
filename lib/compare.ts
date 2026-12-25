import { useSyncExternalStore } from "react";

// Up to four products side by side. Only product IDs are kept, so prices and stock are always current.
const KEY = "CAMX_COMPARE";
export const MAX_COMPARE = 4;
const EMPTY: string[] = [];
let cache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };

export function getCompared(): string[] {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(KEY); } catch { return EMPTY; }
  if (raw === cache.raw) return cache.value;
  let value = EMPTY;
  try { const parsed: unknown = JSON.parse(raw || "[]"); if (Array.isArray(parsed)) value = parsed.filter((id): id is string => typeof id === "string").slice(0, MAX_COMPARE); } catch { /* Corrupt data is treated as empty. */ }
  cache = { raw, value };
  return value;
}
export function setCompared(ids: string[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(ids)); } catch { return; }
  window.dispatchEvent(new Event("storage"));
}
const subscribe = (onChange: () => void) => { window.addEventListener("storage", onChange); return () => window.removeEventListener("storage", onChange); };
export const useCompared = () => useSyncExternalStore(subscribe, getCompared, () => EMPTY);
