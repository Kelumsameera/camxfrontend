"use client";

import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { apiUrl, buildApiHeaders } from "@/lib/api";

export type BankTransferOrder = {
  orderId: string;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  bankTransfer?: {
    transferReference: string;
    transferDate: string;
    transferredAmount: number;
    proofName?: string | null;
    verificationStatus: string;
    audit?: { actorEmail: string; action: string; reason: string; at: string; verifiedAmount?: number }[];
  };
};

export default function BankTransferVerification({ order }: { order: BankTransferOrder }) {
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  if (!["BANK_TRANSFER", "BankTransfer"].includes(order.paymentMethod || "")) return null;
  const transfer = order.bankTransfer;
  const canVerify = order.status === "pending" && order.paymentStatus === "Pending" && transfer?.verificationStatus === "Pending";

  async function verify(decision: "Approved" | "Rejected") {
    if (reason.trim().length < 3) return toast.error("Add a verification note (at least 3 characters).");
    if (decision === "Approved" && (!confirmed || !Number.isFinite(Number(amount)) || Number(amount) <= 0)) return toast.error("Confirm the bank statement and enter the verified amount.");
    setSaving(true);
    try {
      await axios.patch(apiUrl(`/api/orders/${encodeURIComponent(order.orderId)}/bank-transfer/verify`), {
        decision, reason: reason.trim(), ...(decision === "Approved" ? { verifiedAmount: Number(amount) } : {}),
      }, { headers: buildApiHeaders() });
      toast.success(`Bank transfer ${decision.toLowerCase()}.`);
      window.location.reload();
    } catch (error) {
      toast.error(axios.isAxiosError(error) ? error.response?.data?.message || "Verification failed." : "Verification failed.");
    } finally { setSaving(false); }
  }

  return (
    <section className="rounded-3xl border border-border bg-neutral-50 p-6 dark:bg-white/5">
      <h3 className="text-lg font-black">Bank Transfer Verification</h3>
      <p className="mt-2 text-sm">Payment: {order.paymentStatus || "Pending"} · Verification: {transfer?.verificationStatus || "Details unavailable"}</p>
      {transfer ? (
        <>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-neutral-500">Reference</dt><dd className="break-all font-semibold">{transfer.transferReference}</dd></div>
            <div><dt className="text-neutral-500">Transfer date</dt><dd>{transfer.transferDate}</dd></div>
            <div><dt className="text-neutral-500">Submitted amount</dt><dd>LKR {transfer.transferredAmount.toLocaleString()}</dd></div>
          </dl>
          {transfer.proofName && <p className="mt-3 text-xs text-neutral-500">Customer file name: {transfer.proofName}. No file was uploaded; this is informational only.</p>}
          {canVerify && (
            <div className="mt-5 space-y-3">
              <p className="text-sm text-neutral-600 dark:text-neutral-300">Check the actual bank statement before approving. Customer references and file names do not confirm settlement.</p>
              <label className="block text-sm">Verified bank statement amount (LKR)<input type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 block h-11 w-full rounded-xl border border-border bg-transparent px-3" /></label>
              <label className="block text-sm">Verification note<textarea maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full rounded-xl border border-border bg-transparent p-3" /></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I confirmed this payment on the bank statement.</label>
              <div className="flex gap-3">
                <button type="button" disabled={saving || !confirmed || !amount || reason.trim().length < 3} onClick={() => verify("Approved")} className="rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white disabled:opacity-40">{saving ? "Saving…" : "Approve payment"}</button>
                <button type="button" disabled={saving || reason.trim().length < 3} onClick={() => verify("Rejected")} className="rounded-xl border border-red-300 px-4 py-2 font-bold text-red-600 disabled:opacity-40">Reject transfer</button>
              </div>
            </div>
          )}
          {transfer.audit?.map((entry, index) => <p key={index} className="mt-4 border-t border-border pt-3 text-sm">{entry.action} by {entry.actorEmail} on {new Date(entry.at).toLocaleString()}: {entry.reason}{entry.verifiedAmount != null ? ` · LKR ${entry.verifiedAmount.toLocaleString()}` : ""}</p>)}
        </>
      ) : <p className="mt-3 text-sm">This legacy order has no transfer details. Verify and reconcile it separately.</p>}
    </section>
  );
}
