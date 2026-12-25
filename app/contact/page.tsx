import type { Metadata } from "next";
import ContactForm from "../components/ContactForm";
import { contactDefaults, telHref } from "../components/InfoPage";
import { getContent, getSettings } from "@/lib/server";
import { whatsappHref } from "@/lib/shop";

export const metadata: Metadata = { title: "Contact us", description: "Contact CAMX.lk about CCTV products, installation and support.", alternates: { canonical: "/contact" } };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ subject?: string | string[] }> }) {
  const [settings, { contact }, { subject }] = await Promise.all([getSettings(), getContent("site"), searchParams]);
  const phone = settings.contactPhone || contactDefaults.phone;
  const email = settings.contactEmail || contactDefaults.email;
  const address = settings.contactAddress || contactDefaults.address;
  return (
    <main className="page">
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h1 className="title">{contact.title || "Contact us"}</h1>
          {contact.intro && <p className="mt-4 text-lg leading-8 text-subtle">{contact.intro}</p>}
          <dl className="mt-10 space-y-6">
            <div><dt className="font-semibold">Phone</dt><dd><a href={telHref(phone)} className="link">{phone}</a></dd></div>
            <div><dt className="font-semibold">Email</dt><dd><a href={`mailto:${email}`} className="link">{email}</a></dd></div>
            <div><dt className="font-semibold">Address</dt><dd className="text-subtle">{address}<br /><a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} className="link text-sm">Open in Google Maps</a></dd></div>
            {contact.whatsapp && <div><dt className="font-semibold">WhatsApp</dt><dd><a href={whatsappHref(contact)} target="_blank" rel="noopener noreferrer" className="link">Send a message</a></dd></div>}
            {contact.hours && <div><dt className="font-semibold">Hours</dt><dd className="text-subtle">{contact.hours}</dd></div>}
          </dl>
        </div>
        <ContactForm subject={typeof subject === "string" ? subject.slice(0, 150) : ""} />
      </div>
    </main>
  );
}
