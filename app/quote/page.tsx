import type { Metadata } from "next";
import QuoteForm from "./QuoteForm";
import { getProductsById } from "@/lib/server";

export const metadata: Metadata = { title: "Request a quotation", description: "Ask CAMX.lk for bulk prices, project quotations and business orders.", alternates: { canonical: "/quote" } };

export default async function QuotePage({ searchParams }: { searchParams: Promise<{ product?: string | string[]; option?: string | string[] }> }) {
  const { product: id, option } = await searchParams;
  const [product] = typeof id === "string" ? await getProductsById([id]) : [];
  const variant = product?.variants?.find((item) => item.sku === option) || product?.variants?.[0];
  return (
    <main className="page"><div className="mx-auto max-w-3xl px-4 sm:px-6">
      <h1 className="title">Request a quotation</h1>
      <p className="mt-4 text-lg leading-8 text-subtle">For larger quantities, projects and company purchases. We reply by email with prices you can print, accept or decline.</p>
      <QuoteForm first={product ? { productId: product.productId, variantSku: variant?.sku || "", name: [product.name, variant?.name].filter(Boolean).join(", "), quantity: 10 } : undefined} />
    </div></main>
  );
}
