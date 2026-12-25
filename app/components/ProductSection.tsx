import Link from "next/link";
import type { Product } from "@/lib/shop";
import ProductCard from "./ProductCard";

export default function ProductSection({ title, products, href }: { title: string; products: Product[]; href?: string }) {
  if (!products.length) return null;
  return (
    <section className="shell py-10 lg:py-14">
      <div className="mb-6 flex items-end justify-between gap-4"><h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>{href && <Link href={href} className="link shrink-0 py-2 text-sm">View all</Link>}</div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">{products.map((product) => <li key={product._id}><ProductCard product={product} /></li>)}</ul>
    </section>
  );
}
