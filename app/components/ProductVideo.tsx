"use client";

import { Play } from "lucide-react";
import { useState } from "react";
import { posterOf } from "@/lib/media";

// Uploaded videos load when they are played. Nothing is requested from YouTube until the visitor chooses to play.
export default function ProductVideo({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const frame = "aspect-video w-full rounded-2xl";
  if (id.startsWith("https://")) return <video controls preload="none" playsInline poster={posterOf(id)} src={id} aria-label={title} className={`${frame} bg-[#0b1220] object-contain`} />;
  if (playing) return <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className={frame} />;
  return <button type="button" onClick={() => setPlaying(true)} className={`${frame} flex flex-col items-center justify-center gap-3 bg-[#0b1220] px-6 text-white hover:bg-[#162036]`}><Play size={36} aria-hidden /><span className="font-medium">Play {title}</span><span className="text-sm text-white/75">Loads from YouTube</span></button>;
}
