"use client";

import type { Location } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import { Field } from "./ui";

export const useLocations = () => useApi<Location[]>("/api/inventory/locations").data || [];
export const locationName = (locations: Location[], code?: string | null) => locations.find((entry) => entry.code === (code || "main"))?.name || code || "Main store";

// Shops with a single location never see the question.
export default function LocationSelect({ label, value, onChange, all, storesOnly, locations }: { label: string; value: string; onChange: (code: string) => void; all?: string; storesOnly?: boolean; locations: Location[] }) {
  const choices = locations.filter((entry) => (entry.active || entry.code === value) && (!storesOnly || entry.kind === "store"));
  if (choices.length < 2) return null;
  return <Field label={label}><select value={value} onChange={(event) => onChange(event.target.value)} className="field">{all && <option value="">{all}</option>}{choices.map((entry) => <option key={entry.code} value={entry.code}>{entry.name}</option>)}</select></Field>;
}
