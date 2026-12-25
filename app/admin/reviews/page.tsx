"use client";

import Link from "next/link";
import { useState } from "react";
import Stars from "@/app/components/Stars";
import { dateTime, send } from "@/lib/admin";
import { useApi } from "@/lib/useApi";
import { AdminPage, LoadState, Pager, Tabs } from "../ui";

type Review = { _id: string; name: string; rating: number; title: string; comment: string; status: string; verified: boolean; adminReply?: string; createdAt: string; productId?: { name: string; productId: string } | null; userId?: { email: string } | null };
type Filter = "pending" | "approved" | "rejected" | "deleted";

function ReviewItem({ review, filter, onDone }: { review: Review; filter: Filter; onDone: () => void }) {
  const [reply, setReply] = useState(review.adminReply || "");
  const [replying, setReplying] = useState(false);
  const update = async (data: object, message: string) => { if (await send("put", `/api/reviews/admin/${review._id}`, data, message)) { setReplying(false); onDone(); } };
  return (
    <li className="panel p-5">
      <div className="flex flex-wrap items-center gap-3 text-sm"><Stars rating={review.rating} /><strong>{review.name}</strong><span className="text-subtle">{review.userId?.email || "Guest"}{review.verified && ", verified purchase"}</span><span className="text-subtle">{dateTime(review.createdAt)}</span></div>
      <h2 className="mt-3 font-semibold">{review.title}</h2><p className="mt-1 whitespace-pre-line break-words">{review.comment}</p>
      {review.productId && <Link href={`/products/${encodeURIComponent(review.productId.productId)}`} className="link mt-2 inline-block text-sm">{review.productId.name}</Link>}
      {review.adminReply && !replying && <p className="mt-3 rounded-xl bg-muted p-3 text-sm"><strong>Your reply:</strong> {review.adminReply}</p>}
      {replying && <div className="mt-4 space-y-3"><textarea aria-label="Reply" value={reply} maxLength={1000} onChange={(event) => setReply(event.target.value)} className="field" /><button type="button" onClick={() => update({ adminReply: reply }, "Reply saved.")} className="btn btn-primary">Save reply</button></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {filter === "deleted" ? <button type="button" onClick={async () => { if (await send("patch", `/api/reviews/admin/restore/${review._id}`, {}, "Review restored.")) onDone(); }} className="btn btn-outline">Restore</button> : <>
          {filter !== "approved" && <button type="button" onClick={() => update({ status: "approved" }, "Review published.")} className="btn btn-primary">Publish</button>}
          {filter !== "rejected" && <button type="button" onClick={() => update({ status: "rejected" }, "Review rejected.")} className="btn btn-outline">Reject</button>}
          <button type="button" onClick={() => setReplying(!replying)} className="btn btn-outline">{replying ? "Cancel" : "Reply"}</button>
          <button type="button" onClick={async () => { if (await send("delete", `/api/reviews/admin/${review._id}`, undefined, "Review moved to Deleted.")) onDone(); }} className="btn btn-outline">Delete</button>
        </>}
      </div>
    </li>
  );
}

export default function ReviewsPage() {
  const [filter, setFilter] = useState<Filter>("pending");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi<{ reviews: Review[]; totalPages: number }>(`/api/reviews/admin/all?status=${filter}&page=${page}`);
  return (
    <AdminPage title="Reviews">
      <Tabs<Filter> label="Review status" value={filter} onChange={(value) => { setFilter(value); setPage(1); }} options={[{ value: "pending", label: "Waiting" }, { value: "approved", label: "Published" }, { value: "rejected", label: "Rejected" }, { value: "deleted", label: "Deleted" }]} />
      <LoadState loading={loading} error={error} retry={reload} />
      {!loading && data && <>{data.reviews.length ? <ul className="space-y-4">{data.reviews.map((review) => <ReviewItem key={review._id} review={review} filter={filter} onDone={reload} />)}</ul> : <p className="rounded-2xl bg-muted px-6 py-14 text-center text-subtle">{filter === "pending" ? "No reviews are waiting." : "No reviews here."}</p>}<Pager page={page} totalPages={data.totalPages} onPage={setPage} /></>}
    </AdminPage>
  );
}
