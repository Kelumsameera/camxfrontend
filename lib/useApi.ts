"use client";

import axios from "axios";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiUrl, buildApiHeaders } from "./api";
import { clearAuthState, readStoredToken } from "./auth";
import { errorMessage } from "./errors";

// Loads private data for the signed-in user; an expired session returns to sign-in.
export function useApi<T>(path: string) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<{ path: string; data: T | null; error: string }>({ path: "", data: null, error: "" });
  const load = useCallback(async () => {
    const toLogin = () => router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    if (!readStoredToken()) return toLogin();
    try { const { data } = await axios.get<T>(apiUrl(path), { headers: buildApiHeaders() }); setState({ path, data, error: "" }); }
    catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) { clearAuthState(); return toLogin(); }
      setState((current) => ({ path, data: current.data, error: errorMessage(error, "Unable to load this page.") }));
    }
  }, [path, pathname, router]);
  useEffect(() => { void load(); }, [load]);
  const setData = useCallback((data: T) => setState((current) => ({ ...current, data })), []);
  return { data: state.data, error: state.error, loading: state.path !== path, reload: load, setData };
}
