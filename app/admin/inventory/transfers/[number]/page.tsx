"use client";

import { Printer } from "lucide-react";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { dateTime, send } from "@/lib/admin";
import { splitSerials, TRANSFER_STATUS, type Transfer } from "@/lib/stock";
import { useApi } from "@/lib/useApi";
import { locationName, useLocations } from "../../../LocationSelect";
import { AdminPage, Badge, DataTable, Field, LoadState } from "../../../ui";

function Receive({ transfer, place, onDone }: { transfer: Transfer; place: string; onDone: (next: Transfer) => void }) {
  const [lines, setLines] = useState(() => transfer.items.map((item) => ({ received: String(item.quantity), serials: "" })));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const edit = (index: number, change: Partial<(typeof lines)[number]>) => setLines(lines.map((line, at) => (at === index ? { ...line, ...change } : line)));
  const short = transfer.items.some((item, index) => Number(lines[index].received) < item.quantity);
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const next = await send<Transfer>("post", `/api/inventory/transfers/${transfer.number}/receive`, { note, items: transfer.items.map((item, index) => ({ productId: item.productId, variantSku: item.variantSku, received: Number(lines[index].received), serials: splitSerials(lines[index].serials) })) }, "Stock updated");
    setBusy(false);
    if (next) onDone(next);
  }
  return <form onSubmit={save} className="panel space-y-5 p-5 print:hidden"><h2 className="text-lg font-semibold">Receive at {place}</h2>
    <ul className="space-y-3">{transfer.items.map((item, index) => { const fewer = Number(lines[index].received) < item.quantity; return <li key={`${item.productId}|${item.variantSku}`} className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_8rem]"><p className="self-center">{item.name}<span className="block text-sm text-subtle">{item.quantity} sent</span></p><Field label="Arrived"><input required type="number" min="0" max={item.quantity} step="1" value={lines[index].received} onChange={(event) => edit(index, { received: event.target.value })} className="field" /></Field>{fewer && item.serials.length > 0 && <Field label="Serial numbers that arrived" hint="One per line." className="sm:col-span-2"><textarea value={lines[index].serials} onChange={(event) => edit(index, { serials: event.target.value })} className="field" /></Field>}</li>; })}</ul>
    <Field label={short ? "What happened to the missing goods" : "Note"}><input required={short} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} className="field" /></Field>
    <button disabled={busy} className="btn btn-primary">Add to stock</button>
  </form>;
}

export default function TransferPage() {
  const { number } = useParams<{ number: string }>();
  const path = `/api/inventory/transfers/${number}`;
  const locations = useLocations();
  const { data: transfer, loading, error, reload, setData } = useApi<Transfer>(path);
  if (!transfer) return <AdminPage title="Transfer"><LoadState loading={loading} error={error} retry={reload} /></AdminPage>;
  const [from, to] = [locationName(locations, transfer.from), locationName(locations, transfer.to)];
  const move = async (step: "send" | "cancel", question: string) => { if (!window.confirm(question)) return; const next = await send<Transfer>("post", `${path}/${step}`, {}, step === "send" ? "Sent" : "Cancelled"); if (next) setData(next); };
  const done = transfer.status === "received";
  return (
    <AdminPage title={transfer.number} actions={<><Badge tone={TRANSFER_STATUS[transfer.status].tone}>{TRANSFER_STATUS[transfer.status].label}</Badge><button type="button" onClick={() => window.print()} className="btn btn-outline print:hidden"><Printer size={16} aria-hidden />Print</button>
      {["requested", "sent"].includes(transfer.status) && <button type="button" onClick={() => move("cancel", transfer.status === "sent" ? `Cancel this transfer? The goods go back into the stock of ${from}.` : "Cancel this transfer?")} className="btn btn-outline print:hidden">Cancel transfer</button>}
      {transfer.status === "requested" && <button type="button" onClick={() => move("send", `Send now? The goods leave the stock of ${from} and cannot be sold until ${to} receives them.`)} className="btn btn-primary print:hidden">Send goods</button>}</>}>
      <p className="text-lg">{from} to {to}</p>{transfer.note && <p className="text-subtle">{transfer.note}</p>}
      <DataTable label="Products" head={["Product", "Quantity", ...(done ? ["Arrived"] : []), "Serial numbers"]}>{transfer.items.map((item) => <tr key={`${item.productId}|${item.variantSku}`}><td>{item.name}</td><td>{item.quantity}</td>{done && <td>{item.received}{(item.received ?? 0) < item.quantity && <span className="ml-2"><Badge tone="bad">{item.quantity - (item.received ?? 0)} missing</Badge></span>}</td>}<td className="break-words">{item.serials.join(", ")}</td></tr>)}</DataTable>
      {transfer.status === "sent" && <Receive transfer={transfer} place={to} onDone={setData} />}
      <ul className="space-y-1 text-sm text-subtle"><li>Prepared {dateTime(transfer.createdAt)}, {transfer.requestedBy}</li>{transfer.sentAt && <li>Sent {dateTime(transfer.sentAt)}, {transfer.sentBy}</li>}{transfer.receivedAt && <li>Received {dateTime(transfer.receivedAt)}, {transfer.receivedBy}{transfer.receivedNote && `: ${transfer.receivedNote}`}</li>}{transfer.cancelledBy && <li>Cancelled by {transfer.cancelledBy}</li>}</ul>
    </AdminPage>
  );
}
