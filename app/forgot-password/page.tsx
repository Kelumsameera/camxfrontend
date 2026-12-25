"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import AuthCard from "../components/AuthCard";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { otp, newPassword } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true); setError("");
    try {
      if (!sent) { await axios.post(apiUrl(`/api/users/otp/${encodeURIComponent(email.trim())}`)); setSent(true); }
      else { await axios.post(apiUrl("/api/users/reset-password"), { email: email.trim(), otp, newPassword }); toast.success("Password changed. Sign in with your new password."); router.replace("/login"); }
    } catch (problem) { setError(errorMessage(problem, "Something went wrong. Please try again.")); }
    finally { setBusy(false); }
  }

  return (
    <AuthCard title="Reset your password" text={sent ? `If ${email} has an account, a 6-digit code is on its way.` : "We will email you a code to set a new password."} footer={<Link href="/login" className="link">Back to sign in</Link>}>
      <form onSubmit={submit} className="space-y-4">
        {!sent ? <label className="field-label">Email<input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="field mt-1.5" /></label> : <>
          <label className="field-label">6-digit code<input name="otp" required inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" className="field mt-1.5" /></label>
          <label className="field-label">New password<input name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field mt-1.5" /></label>
        </>}
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Please wait…" : sent ? "Set new password" : "Email me a code"}</button>
        {sent && <button type="button" onClick={() => { setSent(false); setError(""); }} className="link w-full text-sm">Use a different email or resend</button>}
      </form>
    </AuthCard>
  );
}
