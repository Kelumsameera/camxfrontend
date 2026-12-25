"use client";

import axios from "axios";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FilePicker, uploadFiles } from "@/app/components/TicketThread";
import { apiUrl } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";
import type { Order } from "@/lib/orders";
import { REASONS, TICKET_TYPES, type Ticket, type TicketType } from "@/lib/support";
import { useApi } from "@/lib/useApi";

type First = { type: TicketType; orderId: string; productId: string; variantSku: string; subject: string };
const PLACEHOLDER: Record<string, string> = { warranty: "What happens, since when, and what you have already tried", technical: "The model, what you see, and what you have already tried", order: "What is wrong with the order", question: "What would you like to know" };

export default function SupportForm({ first }: { first: First }) {
  const router = useRouter();
  const user = useUser();
  const [type, setType] = useState<TicketType>(first.type);
  const [orderId, setOrderId] = useState(first.orderId);
  const [line, setLine] = useState(first.productId ? `${first.productId}|${first.variantSku}` : "");
  const [files, setFiles] = useState<File[]>([]);
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  const { data: orders } = useApi<Order[]>(user ? "/api/orders?mine=true&limit=50" : "");
  const order = orders?.find((item) => item.orderId === orderId);
  const warranty = type === "warranty";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const [productId, variantSku] = warranty && order ? line.split("|") : ["", ""];
    setState({ busy: true });
    try {
      const { data } = await axios.post<Ticket>(apiUrl("/api/support/tickets"), { ...values, type, orderId: type === "question" ? "" : orderId, productId, variantSku });
      if (files.length) await uploadFiles(data.number, data.key || "", files);
      router.push(`/support/${data.number}${user ? "" : `?key=${data.key}`}`);
    } catch (error) { setState({ error: errorMessage(error, "Unable to send your request. Please try again.") }); }
  }
  return (
    <form onSubmit={submit} className="mt-10 space-y-5" key={user?.email || "guest"}>
      <h2 className="text-xl font-semibold">New request</h2>
      <label className="field-label">What do you need help with?<select value={type} onChange={(event) => setType(event.target.value as TicketType)} className="field mt-1.5">{Object.entries(TICKET_TYPES).filter(([value]) => value !== "return").map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      {type !== "question" && (user && orders?.length ? <label className="field-label">Order{type !== "order" && " (optional)"}<select required={type === "order"} value={orderId} onChange={(event) => { setOrderId(event.target.value); setLine(""); }} className="field mt-1.5"><option value="">Choose an order</option>{orders.map((item) => <option key={item.orderId} value={item.orderId}>{new Date(item.createdAt).toLocaleDateString("en-GB")}: {item.items.map((entry) => entry.name).join(", ").slice(0, 80)}</option>)}</select></label>
        : <label className="field-label">Order number{type !== "order" && " (optional)"}<input required={type === "order"} maxLength={60} value={orderId} onChange={(event) => setOrderId(event.target.value)} className="field mt-1.5" /></label>)}
      {warranty && <div className="grid gap-5 sm:grid-cols-2">
        {order && <label className="field-label sm:col-span-2">Product<select required value={line} onChange={(event) => setLine(event.target.value)} className="field mt-1.5"><option value="">Choose the product</option>{order.items.map((item) => <option key={`${item.productId}|${item.variantSku || ""}`} value={`${item.productId}|${item.variantSku || ""}`}>{[item.name, item.variantName].filter(Boolean).join(", ")}</option>)}</select></label>}
        <label className="field-label">Serial number{order && " (optional)"}<input name="serial" required={!order} maxLength={80} pattern="[\w\-.\/ ]+" title="Letters, numbers, dashes, dots and slashes" className="field mt-1.5" /></label>
        <label className="field-label">Problem<select name="reason" className="field mt-1.5">{["defective", "damaged", "not_as_described", "other"].map((value) => <option key={value} value={value}>{REASONS[value]}</option>)}</select></label>
      </div>}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="field-label">Name<input name="name" required maxLength={100} autoComplete="name" defaultValue={user?.name} className="field mt-1.5" /></label>
        {!user && <label className="field-label">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className="field mt-1.5" /></label>}
        <label className="field-label">Phone (optional)<input name="phone" type="tel" maxLength={20} autoComplete="tel" className="field mt-1.5" /></label>
      </div>
      {!warranty && <label className="field-label">Subject<input name="subject" required maxLength={200} defaultValue={first.subject} className="field mt-1.5" /></label>}
      <label className="field-label">Message<textarea name="message" required minLength={10} maxLength={5000} placeholder={PLACEHOLDER[type]} className="field mt-1.5" /></label>
      <FilePicker files={files} onChange={setFiles} />
      {state.error && <p role="alert" className="text-red-700 dark:text-red-400">{state.error}</p>}
      <button disabled={state.busy} className="btn btn-primary">{state.busy ? "Sending…" : "Send request"}</button>
    </form>
  );
}
