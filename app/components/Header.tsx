"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Heart, Menu, X } from "lucide-react";
import { useWishlist } from "@/lib/bag";
import type { CategoryNode } from "@/lib/shop";
import MiniCart from "./MiniCart";
import SearchBox from "./SearchBox";

const UserData = dynamic(() => import("./userData"), { ssr: false, loading: () => <span className="size-11" /> });
const ThemeToggle = dynamic(() => import("./ThemeToggle"), { ssr: false });

const LINKS = [{ href: "/services", label: "Services" }, { href: "/about", label: "About" }, { href: "/contact", label: "Contact" }];

function Count({ value }: { value: number }) {
  return value > 0 ? <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary px-1 text-[11px] font-semibold text-white">{value > 99 ? "99+" : value}</span> : null;
}

export default function Header({ categories, announcement, pcBuilder }: { pcBuilder: boolean; categories: CategoryNode[]; announcement: { text: string; href: string } }) {
  const pathname = usePathname();
  const links = [...(pcBuilder ? [{ href: "/pc-builder", label: "PC builder" }] : []), ...LINKS];
  const menu = useRef<HTMLDialogElement>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const wishlistCount = useWishlist().length;
  const active = categories.filter((category) => category.isActive !== false);

  useEffect(() => { menu.current?.close(); }, [pathname]);
  if (pathname?.startsWith("/admin")) return null;

  const closeMenu = () => menu.current?.close();
  const tone = (href: string) => (pathname?.startsWith(href) ? "text-secondary dark:text-[#8ea6ff]" : "hover:text-secondary dark:hover:text-[#8ea6ff]");

  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-100 focus:rounded-full focus:bg-secondary focus:px-5 focus:py-3 focus:text-white">Skip to content</a>
      {announcement.text && <p className="print:hidden bg-[#0b1220] px-4 py-2.5 text-center text-sm text-white">{announcement.href ? <Link href={announcement.href} className="underline underline-offset-4">{announcement.text}</Link> : announcement.text}</p>}
      <header className="print:hidden sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-lg" onKeyDown={(event) => { if (event.key === "Escape") setShopOpen(false); }}>
        <div className="shell flex h-18 items-center gap-2 lg:gap-6">
          <button type="button" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()} className="icon-btn -ml-2 lg:hidden"><Menu size={22} /></button>
          <Link href="/" aria-label="CAMX.lk home" className="shrink-0"><Image src="/logo.png" alt="CAMX.lk" width={120} height={56} priority className="h-11 w-auto object-contain" /></Link>

          <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium lg:flex">
            <div onMouseLeave={() => setShopOpen(false)}>
              <span className="flex items-center" onMouseEnter={() => setShopOpen(true)}>
                <Link href="/products" onClick={() => setShopOpen(false)} className={`py-6 ${tone("/products")}`}>Shop</Link>
                <button type="button" aria-label="Show categories" aria-expanded={shopOpen} onClick={() => setShopOpen((open) => !open)} className="p-2"><ChevronDown size={15} className={`transition-transform ${shopOpen ? "rotate-180" : ""}`} /></button>
              </span>
              {shopOpen && active.length > 0 && (
                <div className="absolute inset-x-0 top-full border-b border-border bg-card shadow-lg">
                  <div className="shell grid grid-cols-4 gap-8 py-8">
                    {active.map((category) => (
                      <div key={category._id}>
                        <Link href={`/products?category=${category.slug}`} onClick={() => setShopOpen(false)} className="font-semibold hover:text-secondary">{category.name}</Link>
                        <ul className="mt-3 space-y-2 font-normal text-subtle">
                          {category.children.filter((child) => child.isActive !== false).map((child) => <li key={child._id}><Link href={`/products?category=${child.slug}`} onClick={() => setShopOpen(false)} className="hover:text-foreground">{child.name}</Link></li>)}
                        </ul>
                      </div>
                    ))}
                    <div><p className="font-semibold">Browse</p><ul className="mt-3 space-y-2 font-normal text-subtle"><li><Link href="/products" onClick={() => setShopOpen(false)} className="hover:text-foreground">All products</Link></li><li><Link href="/products?onSale=true" onClick={() => setShopOpen(false)} className="hover:text-foreground">Special offers</Link></li></ul></div>
                  </div>
                </div>
              )}
            </div>
            {links.map((link) => <Link key={link.href} href={link.href} className={tone(link.href)}>{link.label}</Link>)}
          </nav>

          <div className="ml-auto hidden max-w-sm flex-1 lg:block"><SearchBox /></div>
          <div className="ml-auto flex items-center lg:ml-0">
            <div className="hidden lg:block"><ThemeToggle /></div>
            <div className="hidden sm:block"><UserData /></div>
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlistCount} items`} className="icon-btn"><Heart size={21} /><Count value={wishlistCount} /></Link>
            <MiniCart />
          </div>
        </div>
        <div className="shell pb-3 lg:hidden"><SearchBox /></div>
      </header>

      <dialog ref={menu} aria-label="Menu" onClick={(event) => { if (event.target === event.currentTarget) closeMenu(); }} className="m-0 h-dvh max-h-none w-[88vw] max-w-sm bg-card text-foreground backdrop:bg-black/50 lg:hidden">
        <div className="flex h-full flex-col overflow-y-auto p-5">
          <div className="flex items-center justify-between"><Image src="/logo.png" alt="" width={100} height={46} className="h-10 w-auto object-contain" /><button type="button" aria-label="Close menu" onClick={closeMenu} className="icon-btn -mr-2"><X size={22} /></button></div>
          <nav aria-label="Mobile" className="mt-4 text-base font-medium">
            <Link href="/products" onClick={closeMenu} className="block py-3">All products</Link>
            {active.map((category) => (
              <div key={category._id} className="border-t border-border py-2">
                <Link href={`/products?category=${category.slug}`} onClick={closeMenu} className="block py-2">{category.name}</Link>
                {category.children.map((child) => <Link key={child._id} href={`/products?category=${child.slug}`} onClick={closeMenu} className="block py-2 pl-4 text-sm font-normal text-subtle">{child.name}</Link>)}
              </div>
            ))}
            <div className="border-t border-border pt-2">{[...links, { href: "/track-order", label: "Track an order" }].map((link) => <Link key={link.href} href={link.href} onClick={closeMenu} className="block py-3">{link.label}</Link>)}</div>
          </nav>
          <div className="mt-auto space-y-4 border-t border-border pt-5"><UserData compact /><div className="flex items-center justify-between text-sm">Appearance <ThemeToggle /></div></div>
        </div>
      </dialog>
    </>
  );
}
