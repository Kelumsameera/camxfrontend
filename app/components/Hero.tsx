"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Slide } from "@/lib/content/types";
import { isRemoteUnknown, safeImage } from "@/lib/shop";

// Only the first slide's picture is urgent. Slides change when asked, never by themselves.
function Backdrop({ slide, first }: { slide: Slide; first: boolean }) {
  const picture = (src: string, alt: string, show: string, urgent: boolean) => src && <Image src={safeImage(src)} alt={alt} fill priority={urgent} loading={urgent ? undefined : "lazy"} sizes="100vw" unoptimized={isRemoteUnknown(src)} className={`-z-10 object-cover object-right ${show}`} />;
  const dark = Boolean(slide.imageDark);
  const phone = Boolean(slide.mobileImage);
  return (
    <>
      {picture(slide.image, slide.alt, `${phone ? "hidden sm:block" : ""} ${dark ? (phone ? "sm:dark:hidden" : "dark:hidden") : ""}`, first && !phone)}
      {picture(slide.imageDark, slide.alt, phone ? "hidden sm:dark:block" : "hidden dark:block", false)}
      {picture(slide.mobileImage, slide.alt, "sm:hidden", first)}
      {(slide.image || slide.mobileImage) && <div className="absolute inset-0 -z-10 bg-white/85 dark:bg-[#0a0f1c]/85 lg:bg-white/70 lg:dark:bg-[#0a0f1c]/70" />}
    </>
  );
}

export default function Hero({ slides, top }: { slides: Slide[]; top: boolean }) {
  const [index, setIndex] = useState(0);
  if (!slides.length) return null;
  const current = Math.min(index, slides.length - 1);
  const slide = slides[current];
  const Heading = top ? "h1" : "h2";
  const move = (step: number) => setIndex((current + step + slides.length) % slides.length);
  return (
    <section aria-roledescription={slides.length > 1 ? "carousel" : undefined} aria-label={slides.length > 1 ? "Highlights" : undefined} className="relative isolate overflow-hidden">
      <Backdrop key={current} slide={slide} first={top && current === 0} />
      <div className="shell py-20 lg:py-32" aria-live={slides.length > 1 ? "polite" : undefined}>
        <Heading className="max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">{slide.heading}</Heading>
        {slide.text && <p className="mt-5 max-w-lg text-lg leading-8 text-foreground/80">{slide.text}</p>}
        {slide.buttons.length > 0 && <div className="mt-8 flex flex-wrap gap-3">{slide.buttons.map((button, at) => <Link key={at} href={button.href} className={`btn ${at === 0 ? "btn-primary" : "btn-outline"}`}>{button.label}</Link>)}</div>}
      </div>
      {slides.length > 1 && <div className="shell flex items-center gap-2 pb-6"><button type="button" aria-label="Previous slide" onClick={() => move(-1)} className="icon-btn border border-border bg-background/80"><ChevronLeft size={20} aria-hidden /></button><button type="button" aria-label="Next slide" onClick={() => move(1)} className="icon-btn border border-border bg-background/80"><ChevronRight size={20} aria-hidden /></button><span className="ml-2 text-sm">{current + 1} of {slides.length}</span></div>}
    </section>
  );
}
