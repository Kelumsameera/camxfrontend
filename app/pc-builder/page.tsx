import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBuilderSlots, getSettings } from "@/lib/server";
import PcBuilder from "./PcBuilder";

export const metadata: Metadata = { title: "PC builder", description: "Choose the parts of your computer and see whether they fit together.", alternates: { canonical: "/pc-builder" } };

export default async function PcBuilderPage() {
  if (!(await getSettings()).pcBuilder) notFound();
  const slots = await getBuilderSlots();
  return <main className="page"><div className="shell"><h1 className="title">PC builder</h1><p className="mt-3 max-w-2xl text-lg leading-8 text-subtle">Choose your parts. We compare their specifications and tell you what fits, what does not, and what we cannot confirm.</p><PcBuilder slots={slots} /></div></main>;
}
