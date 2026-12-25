import { Minus, Plus } from "lucide-react";

export default function QuantityPicker({ value, max = Infinity, label, onChange }: { value: number; max?: number; label: string; onChange: (value: number) => void }) {
  return (
    <div className="inline-flex h-11 items-center rounded-full border border-border">
      <button type="button" aria-label={`Decrease quantity of ${label}`} disabled={value <= 1} onClick={() => onChange(value - 1)} className="icon-btn disabled:opacity-40"><Minus size={15} /></button>
      <span aria-live="polite" aria-label={`Quantity ${value}`} className="w-7 text-center text-sm font-semibold">{value}</span>
      <button type="button" aria-label={`Increase quantity of ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="icon-btn disabled:opacity-40"><Plus size={15} /></button>
    </div>
  );
}
