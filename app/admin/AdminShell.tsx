"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Boxes, ClipboardList, FolderTree, History, LayoutDashboard, LogOut, Mail, Menu, MessageSquare, Package, ScanBarcode, Settings, Star, Store, TicketPercent, Users, X } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";
import { readStoredToken, readStoredUser, signOut } from "@/lib/auth";

const GROUPS = [
  { title: "Sell", items: [{ name: "Dashboard", href: "/admin", icon: LayoutDashboard }, { name: "Orders", href: "/admin/orders", icon: ClipboardList }, { name: "Point of sale", href: "/admin/pos", icon: ScanBarcode }, { name: "Analytics", href: "/admin/analytics", icon: BarChart3 }] },
  { title: "Catalogue", items: [{ name: "Products", href: "/admin/products", icon: Package }, { name: "Categories", href: "/admin/categories", icon: FolderTree }, { name: "Inventory", href: "/admin/inventory", icon: Boxes }] },
  { title: "Customers", items: [{ name: "Customers", href: "/admin/customers", icon: Users }, { name: "Reviews", href: "/admin/reviews", icon: Star }, { name: "Messages", href: "/admin/messages", icon: MessageSquare }, { name: "Newsletter", href: "/admin/newsletter", icon: Mail }] },
  { title: "Store", items: [{ name: "Coupons", href: "/admin/coupons", icon: TicketPercent }, { name: "Settings", href: "/admin/settings", icon: Settings }, { name: "Activity", href: "/admin/activity", icon: History }] },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const validateAdminAccess = () => {
      const token = readStoredToken();
      const user = readStoredUser<{ role?: string }>();

      if (!token || !user) {
        // Clearing here would fire the storage event this handler listens to, forever.
        setAuthReady(false);
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }

      if (String(user.role || "").toLowerCase() !== "admin") {
        router.replace("/");
        return;
      }

      setAuthReady(true);
    };

    validateAdminAccess();
    window.addEventListener("storage", validateAdminAccess);

    return () => window.removeEventListener("storage", validateAdminAccess);
  }, [router]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  const signOutAdmin = () => {
    router.push("/");
    signOut();
  };

  if (!authReady) return <p role="status" className="flex min-h-screen items-center justify-center text-subtle">Checking admin access…</p>;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-card px-4 lg:hidden print:hidden">
        <span className="font-semibold">CAMX admin</span>
        <button type="button" onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? "Close navigation" : "Open navigation"} aria-expanded={isOpen} aria-controls="admin-navigation" className="icon-btn">{isOpen ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
      <aside id="admin-navigation" className={`fixed left-0 top-0 z-40 flex h-dvh w-64 max-w-[calc(100vw-3rem)] flex-col border-r border-border bg-card pt-16 transition-transform lg:visible lg:translate-x-0 lg:pt-0 print:hidden ${isOpen ? "translate-x-0" : "invisible -translate-x-full"}`}>
        <Link href="/admin" className="hidden h-16 items-center px-6 text-lg font-semibold lg:flex">CAMX admin</Link>
        <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-1 text-sm text-subtle">{group.title}</p>
              {group.items.map(({ name, href, icon: Icon }) => {
                const active = pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));
                return <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setIsOpen(false)} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${active ? "bg-secondary text-white" : "hover:bg-muted"}`}><Icon size={18} aria-hidden />{name}</Link>;
              })}
            </div>
          ))}
        </nav>
        <div className="flex items-center justify-between border-t border-border p-3">
          <div className="flex"><Link href="/" aria-label="View store" title="View store" className="icon-btn"><Store size={18} aria-hidden /></Link><ThemeToggle /></div>
          <button type="button" onClick={signOutAdmin} className="btn px-4 hover:bg-muted"><LogOut size={16} aria-hidden />Sign out</button>
        </div>
      </aside>
      {isOpen && <div onClick={() => setIsOpen(false)} className="fixed inset-0 z-30 bg-black/50 lg:hidden" />}
      <main className="min-w-0 pt-16 lg:ml-64 lg:pt-0 print:m-0 print:p-0">{children}</main>
    </div>
  );
}
