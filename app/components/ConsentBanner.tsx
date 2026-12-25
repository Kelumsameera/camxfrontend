"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ANALYTICS_ID, CONSENT_KEY, startAnalytics } from "@/lib/analytics";
import { useHydrated } from "@/lib/bag";

export default function ConsentBanner() {
  const hydrated = useHydrated();
  const [answered, setAnswered] = useState(false);
  useEffect(() => { startAnalytics(); }, []);
  if (!ANALYTICS_ID || !hydrated || answered || localStorage.getItem(CONSENT_KEY)) return null;

  function answer(value: "granted" | "denied") {
    localStorage.setItem(CONSENT_KEY, value);
    setAnswered(true);
    startAnalytics();
  }
  return (
    <section aria-label="Analytics consent" className="panel fixed inset-x-4 bottom-4 z-50 p-5 shadow-xl sm:left-auto sm:max-w-sm">
      <p className="text-sm">May we use analytics cookies to see how the shop is used? <Link href="/privacy-policy" className="link">Privacy policy</Link></p>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => answer("denied")} className="btn btn-outline flex-1">Decline</button>
        <button type="button" onClick={() => answer("granted")} className="btn btn-outline flex-1">Accept</button>
      </div>
    </section>
  );
}
