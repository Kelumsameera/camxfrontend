import Link from "next/link";
import type { ReactNode } from "react";
import type { PageContent } from "@/lib/content/types";
import { getSettings } from "@/lib/server";
import Rich from "./Rich";

export const contactDefaults = { phone: "+94 72 240 0123", email: "info@camx.lk", address: "187/B/1 Colombo – Horana Road, Bokundara, Piliyandala, Sri Lanka" };
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

// `slots` puts live information where the text has a {{name}} marker, such as {{delivery_charges}}.
export default async function InfoPage({ content, slots = {} }: { content: PageContent; slots?: Record<string, ReactNode> }) {
  const settings = await getSettings();
  const phone = settings.contactPhone || contactDefaults.phone;
  const email = settings.contactEmail || contactDefaults.email;
  return (
    <main className="page">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="title">{content.title}</h1>
        {content.intro && <p className="mt-4 text-lg leading-8 text-subtle">{content.intro}</p>}
        {content.updated && <p className="mt-3 text-sm text-subtle">Last updated: {content.updated}</p>}
        {content.sections.map((section, index) => (
          <section key={index} className="mt-10">
            <h2 className="text-xl font-semibold">{section.title}</h2>
            <div className="mt-3 leading-7 text-foreground/85">{section.html.split(/\{\{(\w+)\}\}/).map((part, at) => (at % 2 ? <div key={at}>{slots[part]}</div> : part && <Rich key={at} html={part} />))}</div>
          </section>
        ))}
        <p className="mt-14 border-t border-border pt-6 text-subtle">Questions? Call <a href={telHref(phone)} className="link">{phone}</a>, email <a href={`mailto:${email}`} className="link">{email}</a> or <Link href="/contact" className="link">send us a message</Link>.</p>
      </div>
    </main>
  );
}
