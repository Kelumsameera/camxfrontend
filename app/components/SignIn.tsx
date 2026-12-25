"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { safeNext, startSession } from "@/lib/session";
import AuthCard from "./AuthCard";
import GoogleButton from "./GoogleButton";

export default function SignIn({ mode, next }: { mode: "login" | "register"; next: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const register = mode === "register";
  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";

  async function finish(token: string) {
    const profile = await startSession(token);
    track(register ? "sign_up" : "login");
    router.replace(safeNext(next, profile.role === "admin" ? "/admin" : "/account"));
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { email, password, firstName, lastName } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true); setError("");
    try {
      if (register) await axios.post(apiUrl("/api/users"), { email, password, firstName, lastName });
      const { data } = await axios.post(apiUrl("/api/users/login"), { email, password });
      await finish(data.token);
    } catch (problem) { setError(errorMessage(problem, register ? "Unable to create your account." : "Unable to sign in.")); setBusy(false); }
  }

  return (
    <AuthCard title={register ? "Create your account" : "Sign in"} text={register ? "Track orders, save addresses and check out faster." : undefined}
      footer={register ? <>Already have an account? <Link href={`/login${suffix}`} className="link">Sign in</Link></> : <>New to CAMX? <Link href={`/register${suffix}`} className="link">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        {register && <div className="grid grid-cols-2 gap-3"><label className="field-label">First name<input name="firstName" required maxLength={80} autoComplete="given-name" className="field mt-1.5" /></label><label className="field-label">Last name<input name="lastName" required maxLength={80} autoComplete="family-name" className="field mt-1.5" /></label></div>}
        <label className="field-label">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className="field mt-1.5" /></label>
        <div>
          <div className="flex items-end justify-between"><label htmlFor="password" className="field-label">Password</label>{!register && <Link href="/forgot-password" className="link mb-1.5 text-sm">Forgot password?</Link>}</div>
          <div className="relative"><input id="password" name="password" type={show ? "text" : "password"} required minLength={register ? 8 : undefined} maxLength={72} aria-describedby={register ? "password-help" : undefined} autoComplete={register ? "new-password" : "current-password"} className="field pr-16" /><button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 px-4 text-sm font-medium">{show ? "Hide" : "Show"}</button></div>
          {register && <p id="password-help" className="mt-1.5 text-sm text-subtle">At least 8 characters.</p>}
        </div>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
        {register && <p className="text-sm text-subtle">By creating an account you accept our <Link href="/terms-and-conditions" className="link">terms</Link> and <Link href="/privacy-policy" className="link">privacy policy</Link>.</p>}
      </form>
      <GoogleButton disabled={busy} onToken={finish} onError={setError} />
    </AuthCard>
  );
}
