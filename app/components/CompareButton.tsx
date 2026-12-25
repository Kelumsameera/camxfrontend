"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { MAX_COMPARE, setCompared, useCompared } from "@/lib/compare";
import type { Product } from "@/lib/shop";

export default function CompareButton({ product }: { product: Product }) {
  const ids = useCompared();
  const on = ids.includes(product.productId);
  return (
    <span className="flex items-center gap-4 text-sm">
      <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium"><input type="checkbox" checked={on} className="size-5 accent-secondary" onChange={() => {
        if (!on && ids.length >= MAX_COMPARE) return toast.error(`You can compare ${MAX_COMPARE} products at a time.`);
        setCompared(on ? ids.filter((id) => id !== product.productId) : [...ids, product.productId]);
      }} />Compare</label>
      {ids.length > 0 && <Link href="/compare" className="link">View comparison ({ids.length})</Link>}
    </span>
  );
}
