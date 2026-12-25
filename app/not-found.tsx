import type { Metadata } from "next";
import EmptyState from "./components/EmptyState";

export const metadata: Metadata = { title: "Page not found" };
export default function NotFound() {
  return <main className="page"><div className="shell"><h1 className="title mb-8">Page not found</h1><EmptyState title="This page does not exist" text="It may have moved, or the product is no longer sold." href="/products" action="Browse products" /></div></main>;
}
