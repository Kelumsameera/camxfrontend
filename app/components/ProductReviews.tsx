"use client";

import axios from "axios";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Star, ThumbsUp } from "lucide-react";
import { apiUrl, buildApiHeaders } from "@/lib/api";
import { readStoredToken } from "@/lib/auth";
import { useHydrated } from "@/lib/bag";
import { errorMessage } from "@/lib/errors";
import type { Review } from "@/lib/shop";
import Stars from "./Stars";

type Data = { reviews: Review[]; totalPages: number; page: number };

export default function ProductReviews({ productId }: { productId: string }) {
  const signedIn = Boolean(useHydrated() && readStoredToken());
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [rating, setRating] = useState(0);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    axios.get(apiUrl(`/api/reviews/product/${productId}`)).then((response) => setData({ reviews: response.data.reviews || [], totalPages: response.data.totalPages || 1, page: 1 })).catch(() => setFailed(true));
  }, [productId]);

  async function more() {
    if (!data) return;
    try {
      const response = await axios.get(apiUrl(`/api/reviews/product/${productId}`), { params: { page: data.page + 1 } });
      setData({ ...data, page: data.page + 1, reviews: [...data.reviews, ...response.data.reviews] });
    } catch (error) { toast.error(errorMessage(error, "Unable to load more reviews.")); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!rating) return toast.error("Choose a star rating.");
    setSaving(true);
    try {
      const response = await axios.post(apiUrl("/api/reviews"), { productId, rating, ...Object.fromEntries(new FormData(form)) }, { headers: buildApiHeaders() });
      const review: Review & { status?: string } = response.data.review;
      if (!review.status || review.status === "approved") setData((current) => ({ page: 1, totalPages: 1, ...current, reviews: [review, ...(current?.reviews || [])] }));
      toast.success(review.status && review.status !== "approved" ? "Thank you. Your review will appear once approved." : "Thank you for your review.");
      form.reset(); setRating(0); setOpen(false);
    } catch (error) { toast.error(errorMessage(error, "Unable to save your review.")); }
    finally { setSaving(false); }
  }
  async function vote(id: string) {
    try {
      const response = await axios.patch(apiUrl(`/api/reviews/vote/${id}`), { type: "helpful" }, { headers: buildApiHeaders() });
      setData((current) => current && { ...current, reviews: current.reviews.map((review) => (review._id === id ? { ...review, helpful: response.data.review.helpful } : review)) });
    } catch (error) { toast.error(errorMessage(error, "Unable to record your vote.")); }
  }

  return (
    <section id="reviews" className="mt-16 scroll-mt-32 border-t border-border pt-12">
      <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-2xl font-semibold tracking-tight">Customer reviews</h2><button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn btn-outline">{open ? "Cancel" : "Write a review"}</button></div>
      {open && (
        <form onSubmit={submit} className="panel mt-6 grid max-w-2xl gap-4 p-6">
          <fieldset><legend className="field-label">Your rating</legend><div className="flex">{[1, 2, 3, 4, 5].map((step) => <button key={step} type="button" aria-label={`${step} star${step > 1 ? "s" : ""}`} aria-pressed={rating === step} onClick={() => setRating(step)} className="flex size-11 items-center justify-center"><Star className={step <= rating ? "fill-amber-500 text-amber-500" : "text-subtle"} /></button>)}</div></fieldset>
          <label className="field-label">Your name<input name="name" required minLength={2} maxLength={100} autoComplete="name" className="field mt-1.5" /></label>
          <label className="field-label">Title<input name="title" required minLength={2} maxLength={150} className="field mt-1.5" /></label>
          <label className="field-label">Review<textarea name="comment" required minLength={3} maxLength={3000} className="field mt-1.5" /></label>
          {!signedIn && <p className="text-sm text-subtle">You are not signed in, so we will check your review before it appears. <Link href="/login" className="link">Sign in</Link> to post it straight away.</p>}
          <button disabled={saving} className="btn btn-primary justify-self-start">{saving ? "Saving…" : "Post review"}</button>
        </form>
      )}
      {failed && <p role="alert" className="mt-6 text-subtle">Reviews could not be loaded. Refresh the page to try again.</p>}
      {data && !data.reviews.length && <p className="mt-6 text-subtle">No reviews yet.</p>}
      <ul className="mt-2 divide-y divide-border">
        {data?.reviews.map((review) => (
          <li key={review._id} className="max-w-3xl py-7">
            <Stars rating={review.rating} />
            <h3 className="mt-2 font-semibold">{review.title}</h3>
            <p className="mt-1 whitespace-pre-line leading-7">{review.comment}</p>
            {review.adminReply && <p className="mt-3 rounded-xl bg-muted p-4 text-sm"><strong>CAMX reply:</strong> {review.adminReply}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 text-sm text-subtle"><span>{review.name}, {new Date(review.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>{review.verified && <span className="text-emerald-700 dark:text-emerald-400">Verified purchase</span>}<button type="button" onClick={() => vote(review._id)} className="inline-flex min-h-11 items-center gap-1.5 hover:text-foreground"><ThumbsUp size={15} />Helpful{review.helpful > 0 && ` (${review.helpful})`}</button></div>
          </li>
        ))}
      </ul>
      {data && data.page < data.totalPages && <button type="button" onClick={more} className="btn btn-outline">Load more reviews</button>}
    </section>
  );
}
