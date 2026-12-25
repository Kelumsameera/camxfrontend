import Link from "next/link";
import type { ReactNode } from "react";
import { getSettings } from "@/lib/server";

export const contactDefaults = { phone: "+94 72 240 0123", email: "info@camx.lk", address: "187/B/1 Colombo – Horana Road, Bokundara, Piliyandala, Sri Lanka" };
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export type InfoSection = { title: string; text?: ReactNode; items?: ReactNode[] };

export default async function InfoPage({ title, intro, updated, sections }: { title: string; intro: string; updated?: string; sections: InfoSection[] }) {
  const settings = await getSettings();
  const phone = settings.contactPhone || contactDefaults.phone;
  const email = settings.contactEmail || contactDefaults.email;
  return (
    <main className="page">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h1 className="title">{title}</h1>
        <p className="mt-4 text-lg leading-8 text-subtle">{intro}</p>
        {updated && <p className="mt-3 text-sm text-subtle">Last updated: {updated}</p>}
        {sections.map((section) => (
          <section key={section.title} className="mt-10">
            <h2 className="text-xl font-semibold">{section.title}</h2>
            {section.text && <div className="mt-3 leading-7 text-foreground/85">{section.text}</div>}
            {section.items && <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-foreground/85">{section.items.map((item, index) => <li key={index}>{item}</li>)}</ul>}
          </section>
        ))}
        <p className="mt-14 border-t border-border pt-6 text-subtle">Questions? Call <a href={telHref(phone)} className="link">{phone}</a>, email <a href={`mailto:${email}`} className="link">{email}</a> or <Link href="/contact" className="link">send us a message</Link>.</p>
      </div>
    </main>
  );
}
