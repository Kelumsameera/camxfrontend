"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { hasTags, readConsent, rememberSource, saveConsent, startTags, trackPage, type Tags } from "@/lib/analytics";
import { useHydrated } from "@/lib/bag";

const OPEN = "camx:cookie-settings";
export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN));
const never = () => () => {};

export default function ConsentBanner({ tags }: { tags: Tags }) {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const answered = useSyncExternalStore(never, () => Boolean(readConsent()), () => true);
  const [closed, setClosed] = useState(false);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState({ analytics: false, ads: false });
  const [details, setDetails] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const active = hasTags(tags);

  useEffect(() => { if (active) { rememberSource(); startTags(tags); trackPage(); } }, [active, tags, pathname, search]);
  useEffect(() => {
    const show = () => { setChoice(readConsent() || { analytics: false, ads: false }); setDetails(true); setOpen(true); requestAnimationFrame(() => heading.current?.focus()); };
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);
  if (!active || !hydrated || pathname.startsWith("/admin") || (!open && (answered || closed))) return null;

  function answer(analytics: boolean, ads: boolean) {
    saveConsent({ analytics, ads });
    setClosed(true); setOpen(false);
    rememberSource(); startTags(tags); trackPage();
  }
  const adTags = Boolean(tags.googleAds || tags.metaPixel);
  return (
    <section aria-labelledby="cookie-title" className="panel fixed inset-x-4 bottom-4 z-50 p-5 shadow-xl print:hidden sm:left-auto sm:max-w-md">
      <h2 id="cookie-title" ref={heading} tabIndex={-1} className="font-semibold outline-none">Cookies</h2>
      <p className="mt-1 text-sm">May we use cookies to see how the shop is used{adTags && " and to measure our advertising"}? The shop works the same if you decline. <Link href="/privacy-policy" className="link">Privacy policy</Link></p>
      {details && <div className="mt-3 text-sm">{([["analytics", "Statistics about visits", Boolean(tags.ga4)], ["ads", "Measuring our advertising", adTags]] as const).filter(([, , used]) => used).map(([key, label]) => <label key={key} className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={choice[key]} onChange={(event) => setChoice({ ...choice, [key]: event.target.checked })} className="size-5 accent-secondary" />{label}</label>)}</div>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => answer(false, false)} className="btn btn-outline flex-1">Decline</button>
        {details ? <button type="button" onClick={() => answer(choice.analytics, choice.ads)} className="btn btn-outline flex-1">Save choice</button> : <button type="button" onClick={() => setDetails(true)} className="btn btn-outline flex-1">Choose</button>}
        <button type="button" onClick={() => answer(true, adTags)} className="btn btn-outline flex-1">Accept</button>
      </div>
    </section>
  );
}
