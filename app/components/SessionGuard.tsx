"use client";

import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiUrl } from "@/lib/api";
import { refreshUser } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";

type Retried = InternalAxiosRequestConfig & { confirmed?: boolean };

// Keeps the menus in step with the real session, and asks for the password again when the server wants it.
export default function SessionGuard() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const answer = useRef<((ok: boolean) => void) | null>(null);
  const [asking, setAsking] = useState<"password" | "code" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void refreshUser().catch(() => { /* Offline: keep what is shown; the next request decides. */ });
    let open: Promise<boolean> | null = null;
    const ask = async () => {
      const { data } = await axios.get(apiUrl("/api/users/me"));
      setError(""); setAsking(data.user?.mfaEnabled ? "code" : "password");
      return new Promise<boolean>((resolve) => { answer.current = resolve; });
    };
    const id = axios.interceptors.response.use(undefined, async (failure: AxiosError<{ code?: string }>) => {
      const config = failure.config as Retried | undefined;
      const code = failure.response?.data?.code;
      if (code === "MFA_SETUP_REQUIRED" && window.location.pathname.startsWith("/admin")) router.replace("/account/security");
      if (code !== "REAUTH_REQUIRED" || !config || config.confirmed) throw failure;
      open ||= ask().finally(() => { open = null; });
      if (!(await open)) throw failure;
      return axios.request({ ...config, confirmed: true } as Retried);
    });
    return () => axios.interceptors.response.eject(id);
  }, [router]);
  useEffect(() => { if (asking) dialog.current?.showModal(); else dialog.current?.close(); }, [asking]);

  const finish = (ok: boolean) => { setAsking(null); answer.current?.(ok); answer.current = null; };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("value") || "");
    setBusy(true); setError("");
    try { await axios.post(apiUrl("/api/users/reauth"), asking === "code" ? { code: value } : { password: value }); finish(true); }
    catch (problem) { setError(errorMessage(problem, "Unable to confirm it is you.")); }
    finally { setBusy(false); }
  }

  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" onCancel={(event) => { event.preventDefault(); finish(false); }} className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-card p-6 text-foreground backdrop:bg-black/50">
      {asking && <form onSubmit={submit} className="space-y-4">
        <h2 id="confirm-title" className="text-xl font-semibold">Confirm it is you</h2>
        <label className="field-label">{asking === "code" ? "Authenticator or recovery code" : "Password"}<input key={asking} name="value" autoFocus required type={asking === "code" ? "text" : "password"} autoComplete={asking === "code" ? "one-time-code" : "current-password"} maxLength={72} className="field mt-1.5" /></label>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
        <div className="flex gap-3"><button disabled={busy} className="btn btn-primary">Confirm</button><button type="button" onClick={() => finish(false)} className="btn btn-outline">Cancel</button></div>
      </form>}
    </dialog>
  );
}
