"use client";

import axios from "axios";
import Link from "next/link";
import QRCode from "qrcode";
import { useState, type FormEvent, type ReactNode } from "react";
import toast from "react-hot-toast";
import GoogleButton from "@/app/components/GoogleButton";
import { dateTime, download } from "@/lib/admin";
import { apiUrl } from "@/lib/api";
import { isStaff, readStoredUser, saveUser } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";
import type { Profile } from "@/lib/session";
import { useApi } from "@/lib/useApi";

type Device = { _id: string; device: string; ip: string; createdAt: string; lastSeenAt: string; current: boolean };
type Entry = { _id: string; outcome: string; method: string; device: string; ip: string; at: string };
const OUTCOME: Record<string, string> = { success: "Signed in", failed: "Wrong password", blocked: "Account blocked", mfa_failed: "Wrong code" };

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return <section className="grid gap-6 border-t border-border py-10 md:grid-cols-[16rem_1fr]"><div><h2 className="text-lg font-semibold">{title}</h2>{text && <p className="mt-1 text-sm text-subtle">{text}</p>}</div><div className="min-w-0">{children}</div></section>;
}

export default function SecurityPage() {
  const { data: profile, error, setData } = useApi<Profile>("/api/users/profile");
  const devices = useApi<{ sessions: Device[]; history: Entry[] }>("/api/users/sessions");
  const [busy, setBusy] = useState(false);
  const [setup, setSetup] = useState<{ secret: string; image: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);

  async function send<T>(method: "post" | "put" | "delete", path: string, body?: object): Promise<T | null> {
    setBusy(true);
    try { return (await axios.request<T>({ method, url: apiUrl(`/api/users${path}`), data: body })).data; }
    catch (problem) { toast.error(errorMessage(problem, "Unable to save this change.")); return null; }
    finally { setBusy(false); }
  }
  const update = (user: Profile) => { setData(user); saveUser(user); };
  const fields = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>; };

  async function startSetup() {
    const result = await send<{ secret: string; uri: string }>("post", "/mfa/setup");
    if (result) setSetup({ secret: result.secret, image: await QRCode.toDataURL(result.uri, { margin: 2, width: 220 }) });
  }
  async function enable(event: FormEvent<HTMLFormElement>) {
    const result = await send<{ recoveryCodes: string[]; user: Profile }>("post", "/mfa/enable", fields(event));
    if (!result) return;
    setSetup(null); setCodes(result.recoveryCodes); update(result.user); void devices.reload();
  }

  if (!profile) return <main className="page"><div className="shell">{error ? <p role="alert">{error}</p> : <div role="status" aria-label="Loading security settings" className="h-96 animate-pulse rounded-3xl bg-muted" />}</div></main>;
  const staff = isStaff(readStoredUser());

  return (
    <main className="page">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Link href="/account" className="link text-sm">My account</Link>
        <h1 className="title mb-10 mt-2">Security</h1>
        {profile.mfaSetupRequired && <p role="status" className="mb-8 rounded-2xl bg-amber-100 p-5 text-amber-950 dark:bg-amber-950 dark:text-amber-100">Staff accounts need two-step verification. Set it up below to open the admin area.</p>}

        <Section title="Two-step verification" text="A code from your phone is asked for after your password.">
          {codes ? (
            <div className="panel p-5"><p className="font-semibold">Save your recovery codes</p><p className="mt-1 text-sm text-subtle">Each works once if you lose your phone. They are not shown again.</p>
              <ul className="my-4 grid grid-cols-2 gap-2 font-mono text-sm">{codes.map((code) => <li key={code}>{code}</li>)}</ul>
              <div className="flex flex-wrap gap-3"><button type="button" onClick={() => download("camx-recovery-codes.txt", codes.join("\r\n"), "text/plain")} className="btn btn-outline">Download</button><button type="button" onClick={() => setCodes(null)} className="btn btn-primary">I saved them</button></div></div>
          ) : profile.mfaEnabled ? (
            <div className="flex flex-wrap items-center gap-3"><p className="mr-auto font-medium">On</p><button type="button" disabled={busy} onClick={async () => { const result = await send<{ recoveryCodes: string[] }>("post", "/mfa/recovery-codes"); if (result) setCodes(result.recoveryCodes); }} className="btn btn-outline">New recovery codes</button><button type="button" disabled={busy} onClick={async () => { const user = window.confirm("Turn off two-step verification?") && await send<Profile>("post", "/mfa/disable"); if (user) update(user); }} className="btn btn-outline">Turn off</button></div>
          ) : setup ? (
            <form onSubmit={enable} className="panel space-y-4 p-5">
              <p>Scan this with an authenticator app such as Google Authenticator, Microsoft Authenticator or Authy.</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- a generated data image */}
              <img src={setup.image} alt="QR code for your authenticator app" width={220} height={220} className="rounded-xl bg-white" />
              <p className="text-sm">Cannot scan? Enter this key by hand: <code className="break-all font-mono">{setup.secret.match(/.{1,4}/g)?.join(" ")}</code></p>
              <label className="field-label max-w-xs">6-digit code from the app<input name="code" required inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" className="field mt-1.5" /></label>
              <div className="flex gap-3"><button disabled={busy} className="btn btn-primary">Turn on</button><button type="button" onClick={() => setSetup(null)} className="btn btn-outline">Cancel</button></div>
            </form>
          ) : <button type="button" disabled={busy} onClick={startSetup} className="btn btn-primary">Set up</button>}
        </Section>

        <Section title="Password" text="Changing it signs you out on other devices.">
          {profile.hasPassword ? (
            <form onSubmit={async (event) => { const form = event.currentTarget; if (await send("put", "/password", fields(event))) { form.reset(); toast.success("Password changed"); void devices.reload(); } }} className="grid gap-4 sm:grid-cols-2">
              <label className="field-label">Current password<input name="currentPassword" type="password" required autoComplete="current-password" maxLength={72} className="field mt-1.5" /></label>
              <label className="field-label">New password<input name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field mt-1.5" /></label>
              <button disabled={busy} className="btn btn-primary justify-self-start">Change password</button>
            </form>
          ) : <p>You sign in with Google and have no password. <Link href="/forgot-password" className="link">Set one by email</Link>.</p>}
        </Section>

        <Section title="Google sign-in" text={staff ? "Staff still need their authenticator code." : undefined}>
          {profile.googleLinked ? <div className="flex items-center gap-3"><p className="mr-auto font-medium">Linked</p><button type="button" disabled={busy} onClick={async () => { const user = await send<Profile>("delete", "/google-link"); if (user) { update(user); toast.success("Google was unlinked"); } }} className="btn btn-outline">Unlink</button></div>
            : <><p className="mb-4 text-subtle">Not linked.</p><GoogleButton path="/api/users/google-link" divider={false} onDone={(user) => { update(user as unknown as Profile); toast.success("Google is linked"); }} onError={(message) => toast.error(message)} /></>}
        </Section>

        <Section title="Your devices" text="Where your account is signed in now.">
          {devices.data && <><ul className="space-y-3">{devices.data.sessions.map((item) => (
            <li key={item._id} className="panel flex flex-wrap items-center gap-3 p-4 text-sm"><div className="mr-auto"><p className="font-medium">{item.device}{item.current && <span className="ml-2 font-normal text-subtle">This device</span>}</p><p className="text-subtle">Last active {dateTime(item.lastSeenAt)}, {item.ip}</p></div>
              {!item.current && <button type="button" disabled={busy} onClick={async () => { if (await send("delete", `/sessions/${item._id}`)) void devices.reload(); }} className="btn btn-outline">Sign out</button>}</li>
          ))}</ul>
          {devices.data.sessions.length > 1 && <button type="button" disabled={busy} onClick={async () => { if (await send("delete", "/sessions")) { toast.success("Other devices were signed out"); void devices.reload(); } }} className="btn btn-outline mt-4">Sign out all other devices</button>}</>}
        </Section>

        <Section title="Recent activity">
          <ul className="divide-y divide-border text-sm">{devices.data?.history.map((entry) => <li key={entry._id} className="flex flex-wrap justify-between gap-2 py-3"><span>{OUTCOME[entry.outcome] || entry.outcome}<span className="block text-subtle">{entry.device}, {entry.ip}</span></span><time dateTime={entry.at} className="text-subtle">{dateTime(entry.at)}</time></li>)}</ul>
        </Section>
      </div>
    </main>
  );
}
