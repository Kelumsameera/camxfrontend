"use client";

import { useState, type FormEvent } from "react";
import { send } from "@/lib/admin";
import { DISTRICTS, type Settings } from "@/lib/shop";
import { useApi } from "@/lib/useApi";
import { AdminPage, Field, LoadState } from "../ui";

const SECTIONS: { title: string; fields: [Exclude<keyof Settings, "shipping">, string, number, string?][] }[] = [
  { title: "Announcement and promotion", fields: [["announcement", "Announcement bar", 160, "Shown at the top of every page. Leave empty to hide it."], ["promoTitle", "Promotion title", 100], ["promoText", "Promotion text", 240], ["promoLink", "Promotion link", 300, "Starts with / or https://"]] },
  { title: "Contact details", fields: [["contactPhone", "Phone", 30], ["contactEmail", "Email", 254], ["contactAddress", "Address", 200]] },
  { title: "Social links", fields: [["facebook", "Facebook", 300], ["instagram", "Instagram", 300], ["youtube", "YouTube", 300], ["linkedin", "LinkedIn", 300]] },
];

function SettingsForm({ settings }: { settings: Settings }) {
  const { shipping, ...initial } = settings;
  const [text, setText] = useState(initial);
  const [flat, setFlat] = useState(shipping ? String(shipping.flatRate) : "");
  const [free, setFree] = useState(shipping?.freeThreshold != null ? String(shipping.freeThreshold) : "");
  const [rates, setRates] = useState<Record<string, string>>(Object.fromEntries(Object.entries(shipping?.districtRates || {}).map(([name, rate]) => [name, String(rate)])));
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const districtRates = Object.fromEntries(Object.entries(rates).filter(([, rate]) => rate !== "").map(([name, rate]) => [name, Number(rate)]));
    await send("put", "/api/settings", { ...text, ...(flat !== "" && { shipping: { flatRate: Number(flat), freeThreshold: free === "" ? null : Number(free), districtRates } }) }, "Settings saved. The store updates within a few minutes.");
    setSaving(false);
  }
  return (
    <form onSubmit={submit} className="space-y-8">
      {SECTIONS.map((section) => <fieldset key={section.title} className="panel p-5"><legend className="float-left mb-4 w-full text-lg font-semibold">{section.title}</legend><div className="clear-both grid gap-4 sm:grid-cols-2">{section.fields.map(([name, label, max, hint]) => <Field key={name} label={label} hint={hint}><input value={text[name]} maxLength={max} onChange={(event) => setText({ ...text, [name]: event.target.value })} className="field" /></Field>)}</div></fieldset>)}
      <fieldset className="panel p-5"><legend className="float-left mb-4 w-full text-lg font-semibold">Delivery charges (LKR)</legend>
        <div className="clear-both grid gap-4 sm:grid-cols-2"><Field label="Standard charge" hint={shipping ? "Used where a district has no rate of its own." : "Not set, so the store uses its built-in rates. Enter a charge to replace them."}><input type="number" min="0" value={flat} onChange={(event) => setFlat(event.target.value)} className="field" /></Field><Field label="Free delivery from" hint="Leave empty to always charge"><input type="number" min="0" disabled={flat === ""} value={free} onChange={(event) => setFree(event.target.value)} className="field" /></Field></div>
        <details className="mt-5"><summary className="link cursor-pointer">District rates</summary><div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{DISTRICTS.map((name) => <Field key={name} label={name}><input type="number" min="0" disabled={flat === ""} placeholder={flat || undefined} value={rates[name] ?? ""} onChange={(event) => setRates({ ...rates, [name]: event.target.value })} className="field" /></Field>)}</div></details>
      </fieldset>
      <button disabled={saving} className="btn btn-primary">{saving ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

export default function SettingsPage() {
  const { data, loading, error, reload } = useApi<Settings>("/api/settings");
  return <AdminPage title="Settings"><LoadState loading={loading} error={error} retry={reload} />{data && <SettingsForm settings={data} />}</AdminPage>;
}
