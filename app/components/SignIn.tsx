"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { apiUrl } from "@/lib/api";
import { isStaff, saveUser } from "@/lib/auth";
import { userOf } from "@/lib/session";
import { errorMessage } from "@/lib/errors";
import { safeNext } from "@/lib/session";
import AuthCard from "./AuthCard";
import GoogleButton, { type SignInResult } from "./GoogleButton";

type Step = "form" | "confirm" | "mfa";

export default function SignIn({ mode, next }: { mode: "login" | "register"; next: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [account, setAccount] = useState({ email: "", password: "" }); // Kept in memory only, to confirm the email code.
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const register = mode === "register";
  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";

  function finish({ mfaRequired, user }: SignInResult) {
    setError("");
    if (mfaRequired) return setStep("mfa");
    if (!user) return setStep("confirm");
    localStorage.removeItem("CAMX_BAG_MERGED");
    saveUser(user);
    track(register ? "sign_up" : "login");
    router.replace(user.mfaSetupRequired ? "/account/security" : safeNext(next, isStaff(userOf(user)) ? "/admin" : "/account"));
  }
  async function send(event: FormEvent<HTMLFormElement>, work: (values: Record<string, string>) => Promise<void>, fallback: string) {
    event.preventDefault();
    setBusy(true); setError("");
    try { await work(Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>); }
    catch (problem) {
      if (axios.isAxiosError(problem) && problem.response?.data?.code === "EMAIL_NOT_VERIFIED") setStep("confirm");
      else { if (step === "mfa" && axios.isAxiosError(problem) && problem.response?.status === 401) setStep("form"); setError(errorMessage(problem, fallback)); }
    } finally { setBusy(false); }
  }
  const problem = error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>;

  if (step === "mfa") return (
    <AuthCard title="Two-step verification" text="Enter the 6-digit code from your authenticator app, or one of your recovery codes." footer={<button type="button" onClick={() => { setStep("form"); setError(""); }} className="link">Start again</button>}>
      <form onSubmit={(event) => send(event, async ({ code }) => finish((await axios.post(apiUrl("/api/users/mfa/verify"), { code })).data), "Unable to check the code.")} className="space-y-4">
        <label className="field-label">Code<input name="code" required autoFocus autoComplete="one-time-code" maxLength={20} className="field mt-1.5" /></label>
        {problem}<button disabled={busy} className="btn btn-primary w-full">{busy ? "Please wait…" : "Continue"}</button>
      </form>
    </AuthCard>
  );
  if (step === "confirm") return (
    <AuthCard title="Check your email" text={`We sent a 6-digit code to ${account.email}. It works for 10 minutes.`} footer={<button type="button" onClick={() => { setStep("form"); setError(""); }} className="link">Use a different email or resend</button>}>
      <form onSubmit={(event) => send(event, async ({ code }) => finish((await axios.post(apiUrl("/api/users/register/confirm"), { ...account, code })).data), "Unable to confirm your email.")} className="space-y-4">
        <label className="field-label">6-digit code<input name="code" required autoFocus inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" className="field mt-1.5" /></label>
        {problem}<button disabled={busy} className="btn btn-primary w-full">{busy ? "Please wait…" : "Confirm"}</button>
      </form>
    </AuthCard>
  );

  return (
    <AuthCard title={register ? "Create your account" : "Sign in"} text={register ? "Track orders, save addresses and check out faster." : undefined}
      footer={register ? <>Already have an account? <Link href={`/login${suffix}`} className="link">Sign in</Link></> : <>New to CAMX? <Link href={`/register${suffix}`} className="link">Create an account</Link></>}>
      <form onSubmit={(event) => send(event, async ({ email, password, firstName, lastName }) => {
        setAccount({ email: email.trim(), password });
        finish((await axios.post(apiUrl(register ? "/api/users" : "/api/users/login"), register ? { email, password, firstName, lastName } : { email, password })).data);
      }, register ? "Unable to create your account." : "Unable to sign in.")} className="space-y-4">
        {register && <div className="grid grid-cols-2 gap-3"><label className="field-label">First name<input name="firstName" required maxLength={80} autoComplete="given-name" className="field mt-1.5" /></label><label className="field-label">Last name<input name="lastName" required maxLength={80} autoComplete="family-name" className="field mt-1.5" /></label></div>}
        <label className="field-label">Email<input name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={account.email} className="field mt-1.5" /></label>
        <div>
          <div className="flex items-end justify-between"><label htmlFor="password" className="field-label">Password</label>{!register && <Link href="/forgot-password" className="link mb-1.5 text-sm">Forgot password?</Link>}</div>
          <div className="relative"><input id="password" name="password" type={show ? "text" : "password"} required minLength={register ? 8 : undefined} maxLength={72} aria-describedby={register ? "password-help" : undefined} autoComplete={register ? "new-password" : "current-password"} className="field pr-16" /><button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 px-4 text-sm font-medium">{show ? "Hide" : "Show"}</button></div>
          {register && <p id="password-help" className="mt-1.5 text-sm text-subtle">At least 8 characters.</p>}
        </div>
        {problem}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
        {register && <p className="text-sm text-subtle">By creating an account you accept our <Link href="/terms-and-conditions" className="link">terms</Link> and <Link href="/privacy-policy" className="link">privacy policy</Link>.</p>}
      </form>
      <GoogleButton onDone={finish} onError={setError} />
    </AuthCard>
  );
}
