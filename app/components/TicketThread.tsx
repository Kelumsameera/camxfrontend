"use client";

import axios from "axios";
import { FileText, Paperclip } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { dateTime } from "@/lib/admin";
import { apiUrl } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { FILE_TYPES, fileProblem, ticketPath, type SavedReply, type Ticket } from "@/lib/support";

export async function uploadFiles(number: string, key: string, files: File[]): Promise<Ticket | null> {
  let ticket: Ticket | null = null;
  for (const file of files) {
    try { ticket = (await axios.post<Ticket>(apiUrl(ticketPath(number, key, "/files")), file, { headers: { "Content-Type": file.type, "X-File-Name": encodeURIComponent(file.name) } })).data; }
    catch (error) { toast.error(`${file.name}: ${errorMessage(error, "Unable to upload this file.")}`); }
  }
  return ticket;
}

export function FilePicker({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  return <div><label className="btn btn-outline cursor-pointer focus-within:outline-2"><Paperclip size={16} aria-hidden />Attach files<input type="file" multiple accept={FILE_TYPES} className="sr-only" onChange={(event) => { const next = [...files, ...Array.from(event.target.files || [])]; event.target.value = ""; const problem = fileProblem(next); if (problem) toast.error(problem); else onChange(next); }} /></label><span className="ml-3 text-sm text-subtle">Photos or PDF, up to 5 MB each</span>
    {files.length > 0 && <ul className="mt-2 text-sm">{files.map((file, index) => <li key={index} className="flex items-center gap-3"><span className="min-w-0 truncate">{file.name}</span><button type="button" aria-label={`Remove ${file.name}`} onClick={() => onChange(files.filter((_, at) => at !== index))} className="link min-h-10">Remove</button></li>)}</ul>}</div>;
}

export default function TicketThread({ ticket, secret = "", staff = false, replies = [], onChange }: { ticket: Ticket; secret?: string; staff?: boolean; replies?: SavedReply[]; onChange: (ticket: Ticket) => void }) {
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  async function reply(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await axios.post<Ticket>(apiUrl(ticketPath(ticket.number, secret, "/messages")), { message, internal });
      onChange((files.length && await uploadFiles(ticket.number, secret, files)) || data);
      setMessage(""); setFiles([]); setInternal(false);
      toast.success(internal ? "Note saved" : "Message sent");
      box.current?.focus();
    } catch (error) { toast.error(errorMessage(error, "Unable to send your message.")); }
    setBusy(false);
  }
  return (
    <section aria-label="Messages">
      <ol className="space-y-4">{ticket.messages.map((item) => { const mine = staff ? item.from === "staff" : item.from === "customer"; return <li key={item._id} className={`max-w-[42rem] rounded-2xl p-5 ${item.internal ? "border border-dashed border-amber-500 bg-amber-50 dark:bg-amber-950/40" : mine ? "ml-auto w-fit min-w-[60%] bg-secondary/10" : "w-fit min-w-[60%] bg-muted"}`}>
        <p className="text-sm"><strong className="font-semibold">{item.from === "customer" && !staff ? "You" : item.author}</strong> <span className="text-subtle">{dateTime(item.at)}{item.internal && ", internal note"}</span></p>
        <p className="mt-2 whitespace-pre-line break-words leading-7">{item.body}</p>
        {item.files.length > 0 && <ul className="mt-3 flex flex-wrap gap-3">{item.files.map((file) => { const href = ticketPath(ticket.number, secret, `/files/${file.id}`); return <li key={file.id}><a href={href} target="_blank" rel="noopener noreferrer" className="link flex items-center gap-2 text-sm">{file.type.startsWith("image/")
          // Private pictures are served by the API with the visitor's session, so the image optimizer cannot fetch them.
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={href} alt={file.name} loading="lazy" className="size-28 rounded-xl border border-border bg-white object-cover" /> : <><FileText size={18} aria-hidden />{file.name}</>}</a></li>; })}</ul>}
      </li>; })}</ol>
      {ticket.status === "closed" ? <p className="mt-6 text-subtle">This request is closed.</p> : (
        <form onSubmit={reply} className="mt-8 space-y-4">{replies.length > 0 && <label className="field-label">Saved answer<select value="" onChange={(event) => { setMessage((text) => [text.trim(), replies[Number(event.target.value)].body].filter(Boolean).join("\n\n")); box.current?.focus(); }} className="field mt-1.5"><option value="">Choose</option>{replies.map((entry, index) => <option key={index} value={index}>{entry.title}</option>)}</select></label>}<label className="field-label">{staff ? "Answer" : "Add a message"}<textarea ref={box} required maxLength={5000} value={message} onChange={(event) => setMessage(event.target.value)} className="field mt-1.5" /></label>
          <FilePicker files={files} onChange={setFiles} />
          {staff && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={internal} onChange={(event) => setInternal(event.target.checked)} className="size-5 accent-secondary" />Internal note, not shown to the customer</label>}
          <button disabled={busy} className="btn btn-primary">{busy ? "Sending…" : internal ? "Save note" : "Send"}</button></form>)}
    </section>
  );
}
