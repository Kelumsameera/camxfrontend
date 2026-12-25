"use client";

import axios from "axios";
import { useState, type FormEvent } from "react";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try { const { data } = await axios.post(apiUrl("/api/newsletter"), { email }); setMessage(data.message); setEmail(""); }
    catch (error) { setMessage(errorMessage(error, "Unable to subscribe right now.")); }
    finally { setSaving(false); }
  }
  return (
    <form onSubmit={submit}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input type="email" required maxLength={254} autoComplete="email" aria-label="Email address" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 min-w-0 shrink-0 rounded-full sm:flex-1 sm:shrink border border-white/20 bg-white/5 px-5 text-sm text-white placeholder:text-slate-400" />
        <button disabled={saving} className="btn h-12 bg-white text-[#0b1220] hover:bg-slate-200">{saving ? "Subscribing…" : "Subscribe"}</button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm">{message}</p>
    </form>
  );
}
