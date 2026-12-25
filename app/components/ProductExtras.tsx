import Link from "next/link";
import { FileText } from "lucide-react";
import { formatPrice, productHref, type Product, type RelatedProducts } from "@/lib/shop";
import BoughtTogether from "./BoughtTogether";
import ProductVideo from "./ProductVideo";

const STATUS = { yes: ["Works", "text-emerald-700 dark:text-emerald-400"], no: ["Does not work", "text-red-700 dark:text-red-400"], unknown: ["Not confirmed", "text-amber-800 dark:text-amber-300"] } as const;
const heading = "mb-5 text-2xl font-semibold tracking-tight";

export default function ProductExtras({ product, related }: { product: Product; related: RelatedProducts }) {
  const { attributes = [], compatibility = [], documents = [], videos = [] } = product;
  return (
    <div className="mt-16 space-y-14 empty:hidden">
      {related.bundle.length > 0 && <section><h2 className={heading}>In this bundle</h2><ul className="panel divide-y divide-border">{related.bundle.map(({ quantity, product: item }) => <li key={item._id} className="flex justify-between gap-4 px-5 py-4"><Link href={productHref(item)} className="link">{item.name}</Link><span className="shrink-0 text-subtle">{quantity} × {formatPrice(item.price)}</span></li>)}</ul></section>}
      {related.boughtTogether.length > 0 && <BoughtTogether product={product} others={related.boughtTogether} />}
      {attributes.length > 0 && <section><h2 className={heading}>Specifications</h2><dl className="border-t border-border">{attributes.map((row) => <div key={row.name} className="grid gap-1 border-b border-border py-3 sm:grid-cols-[16rem_1fr]"><dt className="text-subtle">{row.name}</dt><dd className="break-words">{row.value}</dd></div>)}</dl></section>}
      {compatibility.length > 0 && <section><h2 className={heading}>Compatibility</h2><ul className="border-t border-border">{compatibility.map((row) => <li key={row.item} className="grid gap-1 border-b border-border py-3 sm:grid-cols-[16rem_10rem_1fr]"><span>{row.item}</span><strong className={`font-medium ${STATUS[row.status][1]}`}>{STATUS[row.status][0]}</strong><span className="text-subtle">{row.note}</span></li>)}</ul>{compatibility.some((row) => row.status === "unknown") && <p className="mt-4 text-sm text-subtle">“Not confirmed” means we have not verified it. <Link href={`/contact?subject=${encodeURIComponent(`Compatibility of ${product.name}`)}`} className="link">Ask us before you buy</Link>.</p>}</section>}
      {videos.length > 0 && <section><h2 className={heading}>Videos</h2><div className="grid gap-5 md:grid-cols-2">{videos.map((id, index) => <ProductVideo key={id} id={id} title={`${product.name} video ${index + 1}`} />)}</div></section>}
      {documents.length > 0 && <section><h2 className={heading}>Manuals and datasheets</h2><ul className="space-y-1">{documents.map((item) => <li key={item.url}><a href={item.url} target="_blank" rel="noopener noreferrer nofollow" className="link inline-flex min-h-11 items-center gap-2"><FileText size={18} aria-hidden />{item.title}</a></li>)}</ul></section>}
    </div>
  );
}
