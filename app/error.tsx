"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="page"><div className="shell"><div className="rounded-3xl bg-muted px-6 py-16 text-center"><h1 className="text-2xl font-semibold">Something went wrong</h1><p className="mt-2 text-subtle">We could not load this page. Please try again.</p><button type="button" onClick={() => retry()} className="btn btn-primary mt-6">Try again</button></div></div></main>;
}
