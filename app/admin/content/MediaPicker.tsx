"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { send } from "@/lib/admin";
import { errorMessage } from "@/lib/errors";
import { uploadImage, type Media } from "@/lib/media";
import { useApi } from "@/lib/useApi";
import { LoadState, Modal, Pager } from "../ui";

export function MediaLibrary({ onPick }: { onPick?: (media: Media) => void }) {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const { data, error, loading, reload } = useApi<{ items: Media[]; page: number; totalPages: number }>(`/api/content/media?page=${page}`);
  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try { for (const file of files) { const media = await uploadImage(file, file.name.replace(/\.\w+$/, "").replace(/[-_]+/g, " ")); if (onPick) return onPick(media); } toast.success("Uploaded"); await reload(); }
    catch (problem) { toast.error(problem instanceof Error && !("isAxiosError" in problem) ? problem.message : errorMessage(problem, "Unable to upload the picture.")); }
    finally { setBusy(false); }
  }
  return (
    <div className="space-y-4">
      <label className={`btn btn-outline cursor-pointer focus-within:ring-2 ${busy ? "pointer-events-none opacity-50" : ""}`}>{busy ? "Uploading…" : "Upload pictures"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" multiple={!onPick} disabled={busy} onChange={(event) => { void upload(event.target.files); event.target.value = ""; }} className="sr-only" /></label>
      <LoadState loading={loading && !data} error={error} retry={reload} />
      {data && !data.items.length && <p className="rounded-2xl bg-muted px-6 py-10 text-center text-subtle">No pictures yet.</p>}
      {data && data.items.length > 0 && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{data.items.map((media) => (
        <li key={media._id} className="panel overflow-hidden text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element -- pictures may come from any https address */}
          <img src={media.url.replace("/image/upload/v", "/image/upload/c_limit,w_400,q_auto/v")} alt={media.alt} loading="lazy" className="aspect-video w-full bg-muted object-contain" />
          <div className="flex items-center justify-between gap-2 p-2"><span className="truncate">{media.alt || "No description"}</span>{onPick ? <button type="button" onClick={() => onPick(media)} className="link min-h-10">Use</button> : <button type="button" onClick={async () => { if (window.confirm("Remove this picture from the library? The file itself stays in Cloudinary.") && await send("delete", `/api/content/media/${media._id}`, undefined, "Removed from the library.")) void reload(); }} className="link min-h-10">Remove</button>}</div>
        </li>
      ))}</ul>}
      {data && <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />}
    </div>
  );
}

export function MediaPicker({ onPick, onClose }: { onPick: (media: Media) => void; onClose: () => void }) {
  return <Modal title="Choose a picture" onClose={onClose}><MediaLibrary onPick={onPick} /></Modal>;
}
