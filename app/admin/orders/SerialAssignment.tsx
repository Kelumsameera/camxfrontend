"use client";

import { useState } from "react";
import { send } from "@/lib/admin";
import type { Order } from "@/lib/orders";
import { splitSerials } from "@/lib/stock";
import { Field } from "../ui";

// Packing staff record which unit goes to which customer.
export default function SerialAssignment({ order, onDone }: { order: Order; onDone: () => void }) {
  const [text, setText] = useState<Record<number, string>>({});
  if (!["confirmed", "processing", "packed", "shipped", "delivered", "COMPLETED", "fulfilled"].includes(order.status)) return null;
  return <section className="panel p-5"><h2 className="font-semibold">Serial numbers</h2><ul className="mt-3 space-y-4">{order.items.map((item, index) => { const missing = item.quantity - (item.serials?.length || 0); return <li key={index} className="text-sm"><p className="font-medium">{item.name}</p>{Boolean(item.serials?.length) && <p className="break-words text-subtle">{item.serials!.join(", ")}</p>}{missing > 0 && <form className="mt-2 flex items-end gap-2" onSubmit={async (event) => { event.preventDefault(); if (await send("post", `/api/inventory/orders/${encodeURIComponent(order.orderId)}/serials`, { productId: item.productId, variantSku: item.variantSku, serials: splitSerials(text[index] || "") })) { setText({ ...text, [index]: "" }); onDone(); } }}><Field label={`Add up to ${missing}, separated by commas`} className="min-w-0 flex-1"><input required value={text[index] || ""} onChange={(event) => setText({ ...text, [index]: event.target.value })} className="field" /></Field><button className="btn btn-outline px-4">Add</button></form>}</li>; })}</ul></section>;
}
