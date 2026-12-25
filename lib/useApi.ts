"use client";

import axios from "axios";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiUrl } from "./api";
import { clearUser, isSignedIn } from "./auth";
import { errorMessage } from "./errors";

// Loads private data for the signed-in user; an ended session returns to sign-in.
export function useApi<T>(path: string) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<{ path: string; data: T | null; error: string }>({ path: "", data: null, error: "" });
  const load = useCallback(async () => {
    if (!path) return;
    try { const { data } = await axios.get<T>(apiUrl(path)); setState({ path, data, error: "" }); }
    catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) { if (isSignedIn()) clearUser(); return router.replace(`/login?next=${encodeURIComponent(pathname)}`); }
      setState((current) => ({ path, data: current.data, error: errorMessage(error, "Unable to load this page.") }));
    }
  }, [path, pathname, router]);
  useEffect(() => { void load(); }, [load]);
  const setData = useCallback((data: T) => setState((current) => ({ ...current, data })), []);
  return { data: state.data, error: state.error, loading: state.path !== path, reload: load, setData };
}
