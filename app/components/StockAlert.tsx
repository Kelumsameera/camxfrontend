"use client";

import axios from "axios";
import { useState, type FormEvent } from "react";
import { apiUrl } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";

export default function StockAlert({ productId, variantSku = "" }: { productId: string; variantSku?: string }) {
  const user = useUser();
  const [state, setState] = useState<{ busy?: boolean; done?: string; error?: string }>({});
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    setState({ busy: true });
    try { const { data } = await axios.post<{ message: string }>(apiUrl(`/api/products/${encodeURIComponent(productId)}/alert`), { email, variantSku }); setState({ done: data.message }); }
    catch (error) { setState({ error: errorMessage(error, "Unable to save your request.") }); }
  }
  if (state.done) return <p role="status" className="mt-5 rounded-2xl bg-muted p-5 text-sm">{state.done}</p>;
  return (
    <form onSubmit={submit} className="mt-5 rounded-2xl bg-muted p-5">
      <label className="field-label" htmlFor="stock-alert">Email me when it is back in stock</label>
      <div className="flex gap-2"><input id="stock-alert" name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={user?.email} aria-invalid={Boolean(state.error)} aria-describedby={state.error ? "stock-alert-error" : undefined} className="field min-w-0 flex-1" /><button disabled={state.busy} className="btn btn-primary">Tell me</button></div>
      {state.error && <p id="stock-alert-error" role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{state.error}</p>}
    </form>
  );
}
