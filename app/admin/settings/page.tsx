"use client";

import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { refreshStore, send } from "@/lib/admin";
import { DISTRICTS, type Business, type Settings } from "@/lib/shop";
import { hasPermission, useUser } from "@/lib/auth";
import { useApi } from "@/lib/useApi";
import { AdminPage, Field, LoadState } from "../ui";

const SECTIONS: { title: string; fields: [Exclude<keyof Settings, "shipping" | "marketing" | "pcBuilder">, string, number, string?][] }[] = [
  { title: "Contact details", fields: [["contactPhone", "Phone", 30], ["contactEmail", "Email", 254], ["contactAddress", "Address", 200]] },
  { title: "Social links", fields: [["facebook", "Facebook", 300], ["instagram", "Instagram", 300], ["youtube", "YouTube", 300], ["linkedin", "LinkedIn", 300]] },
];

const TAGS: [keyof Settings["marketing"], string, string, string][] = [
  ["ga4", "Google Analytics 4", "Looks like G-XXXXXXXXXX", "G-[A-Z0-9]{4,15}"], ["metaPixel", "Meta Pixel", "The number from Events Manager", "\\d{10,20}"],
  ["googleAds", "Google Ads", "Looks like AW-123456789", "AW-\\d{6,15}"], ["googleAdsPurchase", "Google Ads purchase label", "The part after the slash in the conversion's “send to”", "[\\w\\-]{6,60}"],
  ["googleVerification", "Google Search Console code", "Only the content value of the HTML tag", "[\\w=\\-]{20,100}"], ["metaVerification", "Meta domain verification code", "Only the content value of the HTML tag", "[a-z0-9]{20,100}"],
];

function SettingsForm({ settings }: { settings: Settings }) {
  const { shipping, marketing } = settings;
  const mayTag = hasPermission(useUser(), "settings");
  const [tags, setTags] = useState(marketing);
  const [text, setText] = useState(() => Object.fromEntries(SECTIONS.flatMap((section) => section.fields.map(([name]) => [name, settings[name] || ""]))));
  const [flat, setFlat] = useState(shipping ? String(shipping.flatRate) : "");
  const [free, setFree] = useState(shipping?.freeThreshold != null ? String(shipping.freeThreshold) : "");
  const [rates, setRates] = useState<Record<string, string>>(Object.fromEntries(Object.entries(shipping?.districtRates || {}).map(([name, rate]) => [name, String(rate)])));
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const districtRates = Object.fromEntries(Object.entries(rates).filter(([, rate]) => rate !== "").map(([name, rate]) => [name, Number(rate)]));
    if (await send("put", "/api/settings", { ...text, ...(mayTag && { marketing: tags }), ...(flat !== "" && { shipping: { flatRate: Number(flat), freeThreshold: free === "" ? null : Number(free), districtRates } }) }, "")) { await refreshStore(); toast.success("Settings saved."); }
    setSaving(false);
  }
  return (
    <form onSubmit={submit} className="space-y-8">
      {SECTIONS.map((section) => <fieldset key={section.title} className="panel p-5"><legend className="float-left mb-4 w-full text-lg font-semibold">{section.title}</legend><div className="clear-both grid gap-4 sm:grid-cols-2">{section.fields.map(([name, label, max, hint]) => <Field key={name} label={label} hint={hint}><input value={text[name]} maxLength={max} onChange={(event) => setText({ ...text, [name]: event.target.value })} className="field" /></Field>)}</div></fieldset>)}
      <fieldset className="panel p-5"><legend className="float-left mb-4 w-full text-lg font-semibold">Delivery charges (LKR)</legend>
        <div className="clear-both grid gap-4 sm:grid-cols-2"><Field label="Standard charge" hint={shipping ? "Used where a district has no rate of its own." : "Not set, so the store uses its built-in rates. Enter a charge to replace them."}><input type="number" min="0" value={flat} onChange={(event) => setFlat(event.target.value)} className="field" /></Field><Field label="Free delivery from" hint="Leave empty to always charge"><input type="number" min="0" disabled={flat === ""} value={free} onChange={(event) => setFree(event.target.value)} className="field" /></Field></div>
        <details className="mt-5"><summary className="link cursor-pointer">District rates</summary><div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{DISTRICTS.map((name) => <Field key={name} label={name}><input type="number" min="0" disabled={flat === ""} placeholder={flat || undefined} value={rates[name] ?? ""} onChange={(event) => setRates({ ...rates, [name]: event.target.value })} className="field" /></Field>)}</div></details>
      </fieldset>
      {mayTag && <fieldset className="panel p-5"><legend className="float-left mb-1 w-full text-lg font-semibold">Statistics and advertising</legend><p className="clear-both mb-4 text-sm text-subtle">These tags load only for visitors who accept cookies. Leave a field empty to switch it off.</p>
        <div className="grid gap-4 sm:grid-cols-2">{TAGS.map(([name, label, hint, pattern]) => <Field key={name} label={label} hint={hint}><input value={tags[name]} pattern={pattern} title={hint} maxLength={100} onChange={(event) => setTags({ ...tags, [name]: event.target.value.trim() })} className="field" /></Field>)}</div></fieldset>}
      <button disabled={saving} className="btn btn-primary">{saving ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

// Details for invoices and staff. Only administrators change them, and customers never load them.
function BusinessForm({ initial }: { initial: Business }) {
  const [form, setForm] = useState({ ...initial, alertEmail: initial.alertEmail || "", returnDays: String(initial.returnDays ?? 7) });
  const [saving, setSaving] = useState(false);
  const bind = (name: keyof typeof form, maxLength: number) => ({ value: form[name], maxLength, onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }), className: "field" });
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    await send("put", "/api/settings/business", { ...form, returnDays: Number(form.returnDays) }, "Business details saved.");
    setSaving(false);
  }
  return (
    <form onSubmit={submit} className="panel space-y-4 p-5"><h2 className="text-lg font-semibold">Business details</h2><p className="text-sm text-subtle">Printed on invoices. Empty fields are left out.</p>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Registered business name"><input {...bind("legalName", 150)} /></Field><Field label="Business registration number"><input {...bind("registrationNumber", 60)} /></Field><Field label="Tax (VAT) number"><input {...bind("taxNumber", 60)} /></Field>
        <Field label="Days a customer can ask for a return" hint="Counted from delivery. 0 switches online returns off."><input type="number" required min="0" max="365" step="1" {...bind("returnDays", 3)} /></Field>
        <Field label="Alerts go to" hint="New orders to check, support, quotations and low stock."><input type="email" {...bind("alertEmail", 254)} /></Field></div>
      <Field label="Text at the bottom of invoices"><textarea rows={3} {...bind("invoiceNote", 1000)} /></Field>
      <button disabled={saving} className="btn btn-primary">{saving ? "Saving…" : "Save business details"}</button>
    </form>
  );
}

export default function SettingsPage() {
  const admin = hasPermission(useUser(), "settings");
  const business = useApi<Business>(admin ? "/api/settings/business" : "");
  const { data, loading, error, reload } = useApi<Settings>("/api/settings");
  return <AdminPage title="Settings"><LoadState loading={loading} error={error} retry={reload} />{data && <SettingsForm settings={data} />}{admin && business.data && <BusinessForm initial={business.data} />}</AdminPage>;
}
