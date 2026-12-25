"use client";

import { useState } from "react";
import type { Quote } from "@/lib/quote";

export default function CouponField({ code, quote, onChange }: { code: string; quote: Quote | null; onChange: (code: string) => void }) {
  const [text, setText] = useState(code);
  const apply = () => onChange(text.trim().toUpperCase());
  if (code && quote?.couponCode === code) return <p className="flex items-center justify-between text-sm"><span>Coupon <strong>{code}</strong> applied</span><button type="button" onClick={() => { setText(""); onChange(""); }} className="link min-h-11">Remove</button></p>;
  return (
    <div>
      <label htmlFor="coupon" className="field-label">Coupon code</label>
      <div className="flex gap-2"><input id="coupon" value={text} maxLength={30} autoComplete="off" onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); apply(); } }} className="field min-w-0 uppercase" /><button type="button" onClick={apply} className="btn btn-outline">Apply</button></div>
      {code && quote?.couponError && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{quote.couponError}</p>}
    </div>
  );
}
