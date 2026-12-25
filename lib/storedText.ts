import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => { window.addEventListener("storage", onChange); return () => window.removeEventListener("storage", onChange); };

// A small string shared between pages of one browser tab.
export function useStoredText(key: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(subscribe, () => window.sessionStorage.getItem(key) || "", () => "");
  return [value, (next) => { if (next) window.sessionStorage.setItem(key, next); else window.sessionStorage.removeItem(key); window.dispatchEvent(new Event("storage")); }];
}
