"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Facebook, Instagram, Linkedin, Mail, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";
import type { SiteContent } from "@/lib/content/types";
import { whatsappHref, type Settings } from "@/lib/shop";
import { openCookieSettings } from "./ConsentBanner";
import NewsletterForm from "./NewsletterForm";

export default function Footer({ settings, site, cookies }: { settings: Settings; site: SiteContent; cookies: boolean }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  const phone = settings.contactPhone || "+94 72 240 0123";
  const email = settings.contactEmail || "info@camx.lk";
  const socials = [{ href: settings.facebook, label: "Facebook", Icon: Facebook }, { href: settings.instagram, label: "Instagram", Icon: Instagram }, { href: settings.youtube, label: "YouTube", Icon: Youtube }, { href: settings.linkedin, label: "LinkedIn", Icon: Linkedin }].filter((item) => item.href);

  return (
    <footer className="bg-[#0b1220] text-slate-300 print:hidden">
      <div className="shell grid gap-10 border-b border-white/10 py-12 lg:grid-cols-2 lg:items-center">
        <div><h2 className="text-2xl font-semibold text-white">{site.footer.newsletterTitle}</h2><p className="mt-2 text-sm">{site.footer.newsletterText}</p></div>
        <NewsletterForm />
      </div>
      <div className="shell grid grid-cols-2 gap-10 py-14 md:grid-cols-3 lg:grid-cols-5">
        <div className="col-span-2 md:col-span-3 lg:col-span-2">
          <Image src="/logo.png" alt="CAMX.lk" width={120} height={56} className="h-12 w-auto rounded-lg bg-white object-contain p-1" />
          <p className="mt-5 max-w-sm text-sm leading-6">{site.footer.tagline}</p>
          <ul className="mt-5 space-y-3 text-sm">
            <li className="flex gap-3"><Phone size={17} aria-hidden /><a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hover:text-white">{phone}</a></li>
            {site.contact.whatsapp && <li className="flex gap-3"><MessageCircle size={17} aria-hidden /><a href={whatsappHref(site.contact)} target="_blank" rel="noopener noreferrer" className="hover:text-white">WhatsApp</a></li>}
            <li className="flex gap-3"><Mail size={17} aria-hidden /><a href={`mailto:${email}`} className="hover:text-white">{email}</a></li>
            <li className="flex gap-3"><MapPin size={17} aria-hidden /><span>{settings.contactAddress || "187/B/1 Colombo – Horana Road, Bokundara, Piliyandala"}</span></li>
          </ul>
          {socials.length > 0 && <div className="mt-5 flex gap-2">{socials.map(({ href, label, Icon }) => <a key={label} href={href} aria-label={label} target="_blank" rel="noopener noreferrer" className="flex size-11 items-center justify-center rounded-full border border-white/15 hover:border-white hover:text-white"><Icon size={18} /></a>)}</div>}
        </div>
        {site.footer.groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-sm font-semibold text-white">{group.title}</h2>
            <ul className="mt-4 space-y-3 text-sm">{group.links.map(({ label, href }) => <li key={label}><Link href={href} className="hover:text-white">{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <p className="shell border-t border-white/10 py-6 text-sm">© {new Date().getFullYear()} CAMX.lk. All rights reserved.{site.footer.note && ` ${site.footer.note}`}{cookies && <button type="button" onClick={openCookieSettings} className="ml-4 min-h-11 underline hover:text-white">Cookie settings</button>}</p>
    </footer>
  );
}
