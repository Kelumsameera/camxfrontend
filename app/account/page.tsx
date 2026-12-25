"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import toast from "react-hot-toast";
import AddressFields, { type AddressValues } from "../components/AddressFields";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { readStoredToken, saveAuthState, signOut } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";
import { userOf, type Address, type Profile } from "@/lib/session";
import { useApi } from "@/lib/useApi";

const BLANK: AddressValues = { name: "", phone: "", address: "", city: "", district: "Colombo" };

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return <section className="grid gap-6 border-t border-border py-10 md:grid-cols-[16rem_1fr]"><div><h2 className="text-lg font-semibold">{title}</h2>{text && <p className="mt-1 text-sm text-subtle">{text}</p>}</div><div>{children}</div></section>;
}

export default function AccountPage() {
  const router = useRouter();
  const { data: profile, error, setData } = useApi<Profile>("/api/users/profile");
  const [busy, setBusy] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [editing, setEditing] = useState<{ id: string | null; label: string; isDefault: boolean; values: AddressValues } | null>(null);

  // One in-flight change at a time; `done` runs only after the server accepted it.
  async function send<T>(method: "post" | "put" | "delete", path: string, body: object, done: (data: T) => void) {
    if (busy) return;
    setBusy(true);
    try { const { data } = await axios.request<T>({ method, url: apiUrl(`/api/users${path}`), data: body, headers: buildApiHeaders() }); done(data); }
    catch (problem) { toast.error(errorMessage(problem, "Unable to save your changes.")); }
    finally { setBusy(false); }
  }
  const fields = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>; };

  if (!profile) return <main className="page"><div className="shell">{error ? <p role="alert">{error}</p> : <div role="status" aria-label="Loading account" className="h-96 animate-pulse rounded-3xl bg-muted" />}</div></main>;
  const setAddresses = (addresses: Address[]) => setData({ ...profile, addresses });

  return (
    <main className="page">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <h1 className="title">Hello, {profile.firstName}</h1>
        <div className="mb-10 mt-6 flex flex-wrap gap-3"><Link href="/orders" className="btn btn-primary">My orders</Link><Link href="/wishlist" className="btn btn-outline">Wishlist</Link><button type="button" onClick={() => { signOut(); router.replace("/login"); }} className="btn btn-outline">Sign out</button></div>

        <Section title="Email" text={profile.isEmailVerified ? "Verified" : "Not verified yet"}>
          <p>{profile.email}</p>
          {!profile.isEmailVerified && (codeSent ? (
            <form onSubmit={(event) => { const { code } = fields(event); void send("post", "/verify-email", { code }, () => { toast.success("Email verified"); setData({ ...profile, isEmailVerified: true }); }); }} className="mt-4 flex max-w-sm items-end gap-2"><label className="field-label mb-0 flex-1">6-digit code<input name="code" required inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" className="field mt-1.5" /></label><button disabled={busy} className="btn btn-primary">Verify</button></form>
          ) : <button type="button" disabled={busy} onClick={() => send<{ message: string }>("post", "/verify-email/send", {}, (data) => { toast.success(data.message); setCodeSent(true); })} className="btn btn-outline mt-4">Email me a code</button>)}
        </Section>

        <Section title="Profile">
          <form onSubmit={(event) => { const body = fields(event); void send<Profile>("put", "/profile", body, (data) => { setData(data); saveAuthState(readStoredToken() || "", userOf(data)); toast.success("Profile saved"); }); }} className="grid gap-4 sm:grid-cols-2">
            <label className="field-label">First name<input name="firstName" required maxLength={80} autoComplete="given-name" defaultValue={profile.firstName} className="field mt-1.5" /></label>
            <label className="field-label">Last name<input name="lastName" required maxLength={80} autoComplete="family-name" defaultValue={profile.lastName} className="field mt-1.5" /></label>
            <label className="field-label">Phone<input name="phone" type="tel" maxLength={20} autoComplete="tel" defaultValue={profile.phone} className="field mt-1.5" /></label>
            <button disabled={busy} className="btn btn-primary self-end justify-self-start sm:col-span-2">Save profile</button>
          </form>
        </Section>

        <Section title="Addresses" text="Used to fill in checkout.">
          <ul className="space-y-3">{profile.addresses.map((address) => (
            <li key={address._id} className="panel flex flex-wrap items-start justify-between gap-3 p-5">
              <div className="text-sm leading-6"><p className="font-semibold">{address.label}{address.isDefault && <span className="ml-2 font-normal text-subtle">Default</span>}</p><p className="text-subtle">{address.name}, {address.phone}<br />{address.address}, {address.city}, {address.district}</p></div>
              <div className="flex gap-4 text-sm"><button type="button" onClick={() => setEditing({ id: address._id, label: address.label, isDefault: address.isDefault, values: { name: address.name, phone: address.phone, address: address.address, city: address.city, district: address.district } })} className="link min-h-11">Edit</button><button type="button" disabled={busy} onClick={() => send<Address[]>("delete", `/addresses/${address._id}`, {}, setAddresses)} className="min-h-11 text-red-700 hover:underline dark:text-red-400">Delete</button></div>
            </li>
          ))}</ul>
          {editing ? (
            <form onSubmit={(event) => { event.preventDefault(); void send<Address[]>(editing.id ? "put" : "post", `/addresses${editing.id ? `/${editing.id}` : ""}`, { ...editing.values, label: editing.label, isDefault: editing.isDefault }, (data) => { setAddresses(data); setEditing(null); toast.success("Address saved"); }); }} className="panel mt-4 space-y-4 p-5">
              <label className="field-label">Label<input required maxLength={40} value={editing.label} onChange={(event) => setEditing({ ...editing, label: event.target.value })} className="field mt-1.5" /></label>
              <AddressFields values={editing.values} onChange={(values) => setEditing({ ...editing, values })} />
              <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={editing.isDefault} onChange={(event) => setEditing({ ...editing, isDefault: event.target.checked })} className="size-4 accent-secondary" />Use as my default address</label>
              <div className="flex gap-3"><button disabled={busy} className="btn btn-primary">Save address</button><button type="button" onClick={() => setEditing(null)} className="btn btn-outline">Cancel</button></div>
            </form>
          ) : <button type="button" onClick={() => setEditing({ id: null, label: "Home", isDefault: !profile.addresses.length, values: { ...BLANK, name: `${profile.firstName} ${profile.lastName}`.trim(), phone: profile.phone } })} className="btn btn-outline mt-4">Add an address</button>}
        </Section>

        <Section title="Password" text="Changing it signs you out on other devices. If you use Google sign-in, set one with “Forgot password”.">
          <form onSubmit={(event) => { const form = event.currentTarget; const body = fields(event); void send<{ token: string }>("put", "/password", body, (data) => { saveAuthState(data.token); form.reset(); toast.success("Password changed"); }); }} className="grid gap-4 sm:grid-cols-2">
            <label className="field-label">Current password<input name="currentPassword" type="password" required autoComplete="current-password" className="field mt-1.5" /></label>
            <label className="field-label">New password<input name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field mt-1.5" /></label>
            <button disabled={busy} className="btn btn-primary justify-self-start">Change password</button>
          </form>
        </Section>

        {profile.role !== "admin" && <Section title="Delete account" text="Removes your profile, addresses and saved items. Order records are kept for accounting.">
          <form onSubmit={(event) => { const body = fields(event); void send("post", "/delete-account", body, () => { signOut(); toast.success("Your account was deleted"); router.replace("/"); }); }} className="max-w-sm"><label className="field-label">Type {profile.email} to confirm<input name="confirmEmail" type="email" required autoComplete="off" className="field mt-1.5" /></label><button disabled={busy} className="btn btn-danger mt-4">Delete my account</button></form>
        </Section>}
      </div>
    </main>
  );
}
