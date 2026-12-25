"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { CircleUserRound } from "lucide-react";
import { isStaff, signOut, useUser } from "@/lib/auth";
import { isRemoteUnknown } from "@/lib/shop";

export default function UserData({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const user = useUser();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  if (!user) return compact ? <div className="flex gap-3"><Link href="/login" className="btn btn-primary flex-1">Sign in</Link><Link href="/register" className="btn btn-outline flex-1">Register</Link></div> : <Link href="/login" aria-label="Sign in" className="icon-btn"><CircleUserRound size={22} /></Link>;

  const links = [["My account", "/account"], ["My orders", "/orders"], ["Support", "/support"], ...(isStaff(user) ? [["Admin panel", "/admin"]] : [])];
  const logout = async () => { setOpen(false); if (await signOut()) router.push("/login"); else toast.error("Cannot reach the server, so you are still signed in. Try again."); };
  const items = <>{links.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-3 text-sm hover:bg-muted">{label}</Link>)}<button type="button" onClick={logout} className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-red-700 hover:bg-muted dark:text-red-400">Sign out</button></>;
  const details = <><p className="truncate text-sm font-semibold">{user.name || user.email}</p><p className="truncate text-sm text-subtle">{user.email}</p></>;
  if (compact) return <div><div className="mb-2 px-3">{details}</div>{items}</div>;

  const image = user.image && /^(https:\/\/|\/)/.test(user.image) ? user.image : "/default-avatar.png";
  return (
    <div ref={root} className="relative" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <button type="button" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)} className="icon-btn"><Image src={image} alt="" width={32} height={32} unoptimized={isRemoteUnknown(image)} className="size-8 rounded-full border border-border object-cover" /></button>
      {open && <div className="panel absolute right-0 top-full z-50 mt-2 w-60 p-2 shadow-xl"><div className="mb-1 border-b border-border px-3 py-2">{details}</div>{items}</div>}
    </div>
  );
}
