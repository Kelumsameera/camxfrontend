import type { Metadata } from "next";
import CompareTable from "./CompareTable";

export const metadata: Metadata = { title: "Compare products", description: "Compare specifications, warranty and prices side by side.", robots: { index: false } };
export default function ComparePage() {
  return <main className="page"><div className="shell"><h1 className="title mb-8">Compare products</h1><CompareTable /></div></main>;
}
