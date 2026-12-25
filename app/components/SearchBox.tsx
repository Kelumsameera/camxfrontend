"use client";

import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { apiUrl } from "@/lib/api";
import { track } from "@/lib/analytics";
import { formatPrice, isRemoteUnknown, productHref, safeImage, type Product } from "@/lib/shop";

export default function SearchBox({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ query: string; items: Product[] }>({ query: "", items: [] });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = text.trim();

  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      axios.get(apiUrl("/api/products"), { params: { paginated: "true", limit: 6, q: query }, signal: controller.signal })
        .then(({ data }) => { setResult({ query, items: data.products }); setActive(-1); })
        .catch(() => {});
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);

  useEffect(() => {
    const close = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  function go(href: string) { setOpen(false); onNavigate?.(); router.push(href); }
  const items = result.query === query ? result.items : [];
  const show = open && query.length >= 2 && result.query === query;

  return (
    <div ref={box} className="relative w-full">
      <form role="search" onSubmit={(event) => {
        event.preventDefault();
        if (show && items[active]) return go(productHref(items[active]));
        if (query) { track("search", [], { search_term: query }); go(`/products?q=${encodeURIComponent(query)}`); }
      }}>
        <Search aria-hidden size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-subtle" />
        <input type="search" role="combobox" aria-label="Search products" aria-expanded={show} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined} autoComplete="off" placeholder="Search cameras, brands, SKUs" value={text}
          onChange={(event) => { setText(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
            if (!show || !items.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
            event.preventDefault();
            setActive((index) => (event.key === "ArrowDown" ? (index + 1) % items.length : (index <= 0 ? items.length : index) - 1));
          }}
          className="h-11 w-full rounded-full border border-border bg-muted pl-11 pr-4 text-sm" />
      </form>
      {show && (
        <div className="panel absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto p-2 shadow-xl">
          <ul id={listId} role="listbox" aria-label="Suggestions">
            {items.map((product, index) => {
              const image = safeImage(product.images?.[0]);
              return (
                <li key={product._id} id={`${listId}-${index}`} role="option" aria-selected={index === active}>
                  <Link tabIndex={-1} href={productHref(product)} onClick={() => { setOpen(false); onNavigate?.(); }} className={`flex items-center gap-3 rounded-xl p-2 hover:bg-muted ${index === active ? "bg-muted" : ""}`}>
                    <Image src={image} alt="" width={44} height={44} unoptimized={isRemoteUnknown(image)} className="size-11 rounded-lg bg-white object-contain" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{product.name}</span><span className="text-sm text-subtle">{formatPrice(product.price)}</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {items.length ? <button type="button" onClick={() => go(`/products?q=${encodeURIComponent(query)}`)} className="link w-full p-3 text-left text-sm">See all results for “{query}”</button> : <p role="status" className="p-3 text-sm text-subtle">No products match “{query}”. Try a brand or a shorter word.</p>}
        </div>
      )}
    </div>
  );
}
