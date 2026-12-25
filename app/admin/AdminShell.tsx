"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, Cpu, BarChart3, Warehouse, Barcode, Fingerprint, LifeBuoy, PackageMinus, ReceiptText, Truck, Boxes, ClipboardList, CreditCard, FileText, FolderTree, History, LayoutDashboard, ListChecks, LogOut, Mail, Menu, MessageSquare, Package, PanelsTopLeft, ScanBarcode, Send, Settings, Star, Store, TicketPercent, Users, X } from "lucide-react";
import ThemeToggle from "../components/ThemeToggle";
import { hasPermission, isStaff, readStoredUser, refreshUser, signOut, useUser } from "@/lib/auth";
import toast from "react-hot-toast";

const GROUPS = [
  { title: "Sell", items: [{ name: "Dashboard", href: "/admin", icon: LayoutDashboard, needs: "reports" }, { name: "Orders", href: "/admin/orders", icon: ClipboardList, needs: "orders.read" }, { name: "Quotations", href: "/admin/quotes", icon: FileText, needs: "orders" }, { name: "Payments", href: "/admin/payments", icon: CreditCard, needs: "payments" }, { name: "Point of sale", href: "/admin/pos", icon: ScanBarcode, needs: "pos" }, { name: "Till reports", href: "/admin/pos/report", icon: ReceiptText, needs: "pos.manage" }, { name: "Analytics", href: "/admin/analytics", icon: BarChart3, needs: "reports" }] },
  { title: "Catalogue", items: [{ name: "Products", href: "/admin/products", icon: Package, needs: "catalogue" }, { name: "Categories", href: "/admin/categories", icon: FolderTree, needs: "catalogue" }, { name: "Specification templates", href: "/admin/spec-templates", icon: ListChecks, needs: "catalogue" }, { name: "PC builder", href: "/admin/pc-builder", icon: Cpu, needs: "catalogue" }, { name: "Inventory", href: "/admin/inventory", icon: Boxes, needs: "inventory" }, { name: "Branches", href: "/admin/inventory/locations", icon: Warehouse, needs: "inventory" }, { name: "Transfers", href: "/admin/inventory/transfers", icon: ArrowLeftRight, needs: "inventory" }, { name: "Adjustments", href: "/admin/inventory/adjustments", icon: PackageMinus, needs: "inventory" }, { name: "Purchasing", href: "/admin/purchasing", icon: Truck, needs: "purchasing" }, { name: "Serial numbers", href: "/admin/inventory/serials", icon: Fingerprint, needs: "orders.read" }, { name: "Barcode labels", href: "/admin/inventory/labels", icon: Barcode, needs: "inventory" }] },
  { title: "Customers", items: [{ name: "Customers", href: "/admin/customers", icon: Users, needs: "customers.read" }, { name: "Reviews", href: "/admin/reviews", icon: Star, needs: "reviews" }, { name: "Support", href: "/admin/support", icon: LifeBuoy, needs: "support" }, { name: "Messages", href: "/admin/messages", icon: MessageSquare, needs: "support" }, { name: "Newsletter", href: "/admin/newsletter", icon: Mail, needs: "marketing" }] },
  { title: "Store", items: [{ name: "Coupons", href: "/admin/coupons", icon: TicketPercent, needs: "marketing" }, { name: "Content", href: "/admin/content", icon: PanelsTopLeft, needs: "content" }, { name: "Emails", href: "/admin/emails", icon: Send, needs: "emails" }, { name: "Settings", href: "/admin/settings", icon: Settings, needs: "content" }, { name: "Activity", href: "/admin/activity", icon: History, needs: "logs" }] },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const user = useUser();

  // The menu follows the stored profile; the server decides what each request may do.
  useEffect(() => {
    const check = () => {
      const current = readStoredUser();
      if (!current) { setAuthReady(false); return router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`); }
      if (!isStaff(current)) return router.replace("/");
      if (current.mfaSetupRequired) return router.replace("/account/security");
      setAuthReady(true);
    };
    refreshUser().catch(() => null).finally(check);
    window.addEventListener("storage", check);
    return () => window.removeEventListener("storage", check);
  }, [router]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  const signOutAdmin = async () => {
    if (await signOut()) router.push("/"); else toast.error("Cannot reach the server, so you are still signed in. Try again.");
  };
  const groups = GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => hasPermission(user, item.needs)) })).filter((group) => group.items.length);

  if (!authReady) return <p role="status" className="flex min-h-screen items-center justify-center text-subtle">Checking admin access…</p>;

  // The most specific entry is the current one, so a page below another does not mark both.
  const current = groups.flatMap((group) => group.items.map((item) => item.href)).filter((href) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`))).sort((a, b) => b.length - a.length)[0];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-card px-4 lg:hidden print:hidden">
        <span className="font-semibold">CAMX admin</span>
        <button type="button" onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? "Close navigation" : "Open navigation"} aria-expanded={isOpen} aria-controls="admin-navigation" className="icon-btn">{isOpen ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
      <aside id="admin-navigation" className={`fixed left-0 top-0 z-40 flex h-dvh w-64 max-w-[calc(100vw-3rem)] flex-col border-r border-border bg-card pt-16 transition-transform lg:visible lg:translate-x-0 lg:pt-0 print:hidden ${isOpen ? "translate-x-0" : "invisible -translate-x-full"}`}>
        <Link href="/admin" className="hidden h-16 items-center px-6 text-lg font-semibold lg:flex">CAMX admin</Link>
        <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-1 text-sm text-subtle">{group.title}</p>
              {group.items.map(({ name, href, icon: Icon }) => {
                const active = href === current;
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
