"use client";

import { Bold, Heading3, Italic, Link2, List, ListOrdered, RemoveFormatting } from "lucide-react";
import { useEffect, useRef } from "react";
import { sanitizeHtml } from "@/lib/sanitize";

const TOOLS = [["Bold", "bold", Bold], ["Italic", "italic", Italic], ["Heading", "formatBlock", Heading3, "h3"], ["Bulleted list", "insertUnorderedList", List], ["Numbered list", "insertOrderedList", ListOrdered], ["Remove formatting", "removeFormat", RemoveFormatting]] as const;

// A small formatted text box. execCommand is old but is still the only editing command every browser has.
export default function RichEditor({ label, value, onChange }: { label: string; value: string; onChange: (html: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (box.current && box.current.innerHTML !== value && document.activeElement !== box.current) box.current.innerHTML = sanitizeHtml(value); }, [value]);
  const run = (command: string, argument?: string) => { box.current?.focus(); document.execCommand(command, false, argument); onChange(box.current?.innerHTML || ""); };
  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="mt-1.5 rounded-xl border border-border bg-background focus-within:border-secondary">
        <div role="toolbar" aria-label={`Format ${label.toLowerCase()}`} className="flex flex-wrap border-b border-border p-1">
          {TOOLS.map(([name, command, Icon, argument]) => <button key={name} type="button" aria-label={name} title={name} onMouseDown={(event) => event.preventDefault()} onClick={() => run(command, argument)} className="icon-btn size-10"><Icon size={17} aria-hidden /></button>)}
          <button type="button" aria-label="Link" title="Link" onMouseDown={(event) => event.preventDefault()} onClick={() => { const href = window.prompt("Link address, such as /products or https://…"); if (href && /^(\/(?!\/)|https:\/\/|tel:|mailto:)/i.test(href.trim())) run("createLink", href.trim()); }} className="icon-btn size-10"><Link2 size={17} aria-hidden /></button>
        </div>
        <div ref={box} role="textbox" aria-multiline="true" aria-label={label} contentEditable suppressContentEditableWarning onInput={(event) => onChange(event.currentTarget.innerHTML)}
          onPaste={(event) => { event.preventDefault(); document.execCommand("insertText", false, event.clipboardData.getData("text/plain")); }} className="rich min-h-32 p-4 leading-7 outline-none" />
      </div>
    </div>
  );
}
