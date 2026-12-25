"use client";

import axios from "axios";
import { useState, type FormEvent } from "react";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";

export default function ContactForm({ subject }: { subject: string }) {
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { phone, message, ...fields } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setSaving(true); setError("");
    try { await axios.post(apiUrl("/api/contacts"), { ...fields, message: phone ? `${message}\n\nPhone: ${phone}` : message }); setSent(true); }
    catch (problem) { setError(errorMessage(problem, "Your message could not be sent. Please call us instead.")); }
    finally { setSaving(false); }
  }

  if (sent) return <div role="status" className="panel self-start p-8"><h2 className="text-xl font-semibold">Message sent</h2><p className="mt-2 text-subtle">Thank you. We will reply by email or phone.</p><button type="button" onClick={() => setSent(false)} className="btn btn-outline mt-6">Send another message</button></div>;
  return (
    <form onSubmit={submit} className="panel grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
      <label className="field-label sm:col-span-2">Name<input name="name" required maxLength={120} autoComplete="name" className="field mt-1.5" /></label>
      <label className="field-label">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className="field mt-1.5" /></label>
      <label className="field-label">Phone (optional)<input name="phone" type="tel" maxLength={20} autoComplete="tel" className="field mt-1.5" /></label>
      <label className="field-label sm:col-span-2">Subject<input name="subject" required maxLength={200} defaultValue={subject} className="field mt-1.5" /></label>
      <label className="field-label sm:col-span-2">Message<textarea name="message" required maxLength={4900} rows={6} className="field mt-1.5" /></label>
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2 dark:text-red-400">{error}</p>}
      <button disabled={saving} className="btn btn-primary sm:col-span-2 sm:justify-self-start">{saving ? "Sending…" : "Send message"}</button>
    </form>
  );
}
