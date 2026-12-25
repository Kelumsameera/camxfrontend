"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { dateTime, download, send, toCsv } from "@/lib/admin";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { hasPermission, useUser } from "@/lib/auth";
import { getCollection } from "@/lib/collections";
import { errorMessage } from "@/lib/errors";
import { useLocations } from "../LocationSelect";
import { AdminPage, Badge, DataTable, LoadState, Pager } from "../ui";

type User = { _id: string; email: string; firstName?: string; lastName?: string; phone?: string; role?: string; location?: string; isBlocked?: boolean; isEmailVerified?: boolean; createdAt?: string };
const SIZE = 25;
const ROLES = ["customer", "support", "cashier", "manager", "admin"];

export default function CustomersPage() {
  const me = useUser();
  const [canAssign, canBlock] = [hasPermission(me, "staff"), hasPermission(me, "customers.manage")];
  const locations = useLocations().filter((entry) => entry.kind === "store");
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const load = useCallback(async () => {
    try { setUsers((await getCollection<User>(apiUrl("/api/users/all"), { headers: buildApiHeaders() })).data); setError(""); }
    catch (failure) { setError(errorMessage(failure, "Unable to load customers.")); }
  }, []);
  useEffect(() => { queueMicrotask(load); }, [load]);
  const found = useMemo(() => { const q = search.trim().toLowerCase(); return (users || []).filter((user) => `${user.firstName || ""} ${user.lastName || ""} ${user.email} ${user.phone || ""}`.toLowerCase().includes(q)); }, [users, search]);

  async function toggle(user: User) {
    if (!user.isBlocked && !window.confirm(`Block ${user.email}? They will not be able to sign in.`)) return;
    if (await send("put", `/api/users/status/${encodeURIComponent(user.email)}`, { isBlocked: !user.isBlocked }, user.isBlocked ? "Customer unblocked." : "Customer blocked.")) setUsers((list) => list && list.map((item) => (item._id === user._id ? { ...item, isBlocked: !user.isBlocked } : item)));
  }

  async function assign(user: User, role: string) {
    if (!window.confirm(`Change ${user.email} to ${role}? They will have to sign in again.`)) return;
    if (await send("put", `/api/users/role/${encodeURIComponent(user.email)}`, { role }, "Role changed.")) setUsers((list) => list && list.map((item) => (item._id === user._id ? { ...item, role } : item)));
  }

  async function place(user: User, location: string) {
    if (await send("put", `/api/users/location/${encodeURIComponent(user.email)}`, { location }, "Branch changed.")) setUsers((list) => list && list.map((item) => (item._id === user._id ? { ...item, location } : item)));
  }

  return (
    <AdminPage title="Customers" actions={<button type="button" disabled={!users?.length} onClick={() => download("camx-customers.csv", toCsv([["First name", "Last name", "Email", "Phone", "Role", "Joined"], ...found.map((user) => [user.firstName, user.lastName, user.email, user.phone, user.role, user.createdAt])]))} className="btn btn-outline">Export CSV</button>}>
      <input type="search" aria-label="Search customers" placeholder="Name, email or phone" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="field max-w-md" />
      <LoadState loading={!users} error={error} retry={load} />
      {users && <><DataTable label="Customers" head={["Name", "Email", "Role", "Joined", "Status", "Action"]} empty={!found.length && "No customers match."}>
        {found.slice((page - 1) * SIZE, page * SIZE).map((user) => <tr key={user._id}><td>{[user.firstName, user.lastName].filter(Boolean).join(" ") || "No name"}</td><td>{user.email}{user.isEmailVerified === false && <span className="block text-subtle">Email not verified</span>}</td><td>{canAssign && user.email !== me?.email ? <select aria-label={`Role of ${user.email}`} value={user.role === "user" ? "customer" : user.role} onChange={(event) => assign(user, event.target.value)} className="field min-h-10 w-auto py-1">{ROLES.map((role) => <option key={role} value={role}>{role}</option>)}</select> : <span className="capitalize">{user.role}</span>}{canAssign && locations.length > 1 && ["cashier", "manager"].includes(user.role || "") && <select aria-label={`Branch of ${user.email}`} value={user.location || ""} onChange={(event) => place(user, event.target.value)} className="field mt-2 min-h-10 w-auto py-1"><option value="">Any branch</option>{locations.map((entry) => <option key={entry.code} value={entry.code}>{entry.name}</option>)}</select>}</td><td className="whitespace-nowrap">{dateTime(user.createdAt)}</td><td><Badge tone={user.isBlocked ? "bad" : "good"}>{user.isBlocked ? "Blocked" : "Active"}</Badge></td><td>{canBlock && user.email !== me?.email && <button type="button" onClick={() => toggle(user)} className="link min-h-10">{user.isBlocked ? "Unblock" : "Block"}</button>}</td></tr>)}
      </DataTable><Pager page={page} totalPages={Math.ceil(found.length / SIZE)} onPage={setPage} /></>}
    </AdminPage>
  );
}
