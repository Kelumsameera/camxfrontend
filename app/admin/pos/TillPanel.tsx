"use client";

import { useState, type FormEvent } from "react";
import { dateTime, send } from "@/lib/admin";
import { formatPrice } from "@/lib/shop";
import { useUser } from "@/lib/auth";
import type { Till } from "@/lib/stock";
import LocationSelect, { locationName, useLocations } from "../LocationSelect";
import { Field, Modal } from "../ui";

export function OpenTill({ onOpen }: { onOpen: (till: Till) => void }) {
  const home = useUser()?.location || "";
  const locations = useLocations();
  const [chosen, setChosen] = useState("main");
  const [cash, setCash] = useState("");
  const [closed, setClosed] = useState(false);
  async function open(event: FormEvent) { event.preventDefault(); setClosed(true); const till = await send<Till>("post", "/api/pos/session/open", { openingCash: Number(cash), location: home || chosen }, "Till opened"); if (till) onOpen(till); else setClosed(false); }
  return <div className="flex min-h-[70vh] items-center justify-center p-6"><form onSubmit={open} className="panel w-full max-w-sm space-y-5 p-6"><h1 className="text-2xl font-semibold">Open your till</h1>{home ? <p className="text-subtle">{locationName(locations, home)}</p> : <LocationSelect label="Branch" value={chosen} onChange={setChosen} storesOnly locations={locations} />}<Field label="Cash in the drawer (LKR)" hint="Count it before the first sale."><input autoFocus required type="number" min="0" step="0.01" value={cash} onChange={(event) => setCash(event.target.value)} className="field" /></Field><button disabled={closed} className="btn btn-primary w-full">Open till</button></form></div>;
}

export function TillSummary({ till }: { till: Till }) {
  const rows: [string, string][] = [["Opened", dateTime(till.openedAt)], ["Sales", String(till.sales)], ["Opening cash", formatPrice(till.opening)], ["Cash sales", formatPrice(till.cash)], ["Card sales", formatPrice(till.card)], ["Cash added", formatPrice(till.cashIn)], ["Cash taken out", formatPrice(till.cashOut)], ["Cash that should be there", formatPrice(till.expected)], ...(till.counted === null ? [] : [["Cash counted", formatPrice(till.counted)], ["Difference", formatPrice(till.difference ?? 0)]] as [string, string][])];
  return <dl className="divide-y divide-border">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2 text-sm"><dt className="text-subtle">{label}</dt><dd className="font-medium">{value}</dd></div>)}</dl>;
}

export function TillModal({ till, onChange, onClose, onEnded }: { till: Till; onChange: (till: Till) => void; onClose: () => void; onEnded: (till: Till) => void }) {
  const [move, setMove] = useState({ type: "out", amount: "", reason: "" });
  const [count, setCount] = useState({ countedCash: "", note: "" });
  async function moveCash(event: FormEvent) { event.preventDefault(); const next = await send<Till>("post", "/api/pos/session/cash", { ...move, amount: Number(move.amount) }); if (next) { onChange(next); setMove({ type: "out", amount: "", reason: "" }); } }
  async function close(event: FormEvent) { event.preventDefault(); const next = await send<Till>("post", "/api/pos/session/close", { countedCash: Number(count.countedCash), note: count.note }, "Till closed"); if (next) onEnded(next); }
  return (
    <Modal title="Your till" onClose={onClose}>
      <TillSummary till={till} />
      <form onSubmit={moveCash} className="mt-6 space-y-3 border-t border-border pt-5"><h3 className="font-semibold">Add or take out cash</h3><p className="text-sm text-subtle">Record refunds paid from the drawer here too.</p><div className="grid grid-cols-2 gap-3"><Field label="Type"><select value={move.type} onChange={(event) => setMove({ ...move, type: event.target.value })} className="field"><option value="out">Take out</option><option value="in">Add</option></select></Field><Field label="Amount"><input required type="number" min="0.01" step="0.01" value={move.amount} onChange={(event) => setMove({ ...move, amount: event.target.value })} className="field" /></Field><Field label="Reason" className="col-span-2"><input required maxLength={200} value={move.reason} onChange={(event) => setMove({ ...move, reason: event.target.value })} className="field" /></Field></div><button className="btn btn-outline">Record</button></form>
      <form onSubmit={close} className="mt-6 space-y-3 border-t border-border pt-5"><h3 className="font-semibold">Close the till</h3><Field label="Cash counted (LKR)"><input required type="number" min="0" step="0.01" value={count.countedCash} onChange={(event) => setCount({ ...count, countedCash: event.target.value })} className="field" /></Field><Field label="Note"><input maxLength={500} value={count.note} onChange={(event) => setCount({ ...count, note: event.target.value })} className="field" /></Field><button className="btn btn-primary">Close till</button></form>
    </Modal>
  );
}
