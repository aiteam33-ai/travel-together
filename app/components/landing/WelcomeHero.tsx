"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import SearchBar from "../SearchBar";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";
import { tourPhotoUrl } from "@/lib/tour-photos";
import RevealLines from "../animations/RevealLines";
import RollButton from "../animations/RollButton";
import Scribble from "../ui/Scribble";
import HandNote from "../ui/HandNote";

const VIDEO_INTERVAL_MS = 6000;

// TODO(real footage): these are free-license Mixkit stock clips at 360p —
// noticeably soft on a large hero. Swap `video` (and add `webm` once you
// have a transcode, same base name) for real branded footage, ideally
// 1080p/720p MP4 (H.264) + WebM pairs, each under ~4MB. The <video> element
// below already supports multiple <source> tags (mp4 required, webm
// optional) so dropping in new URLs here is the only change needed.
const SLIDES = [
  {
    video: "https://assets.mixkit.co/videos/2168/2168-360.mp4",
    webm: undefined as string | undefined,
    poster: tourPhotoUrl("https://images.unsplash.com/photo-1512343879784-a960bf40e7f2", 1600, 900),
    label: "Beach",
  },
  {
    video: "https://assets.mixkit.co/videos/4132/4132-360.mp4",
    webm: undefined as string | undefined,
    poster: tourPhotoUrl("https://images.unsplash.com/photo-1581793745862-99fde7fa73d2", 1600, 900),
    label: "Mountains",
  },
  {
    video: "https://assets.mixkit.co/videos/41576/41576-360.mp4",
    webm: undefined as string | undefined,
    poster: tourPhotoUrl("https://images.unsplash.com/photo-1661924326425-c14a6426d989", 1600, 900),
    label: "Road trip",
  },
];

// Whether to play background video at all: never for reduced motion, Data
// Saver or slow connections — the poster photos carry the hero there.
function videoAllowed(reduced: boolean): boolean {
  if (reduced) return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType && /(^|-)2g|3g/.test(conn.effectiveType)) return false;
  // Phones get the crossfading photos only — a background video isn't worth
  // a mobile data plan, and it competes with the page for bandwidth.
  if (!window.matchMedia("(min-width: 768px)").matches) return false;
  return true;
}

export default function WelcomeHero() {
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  // Video only starts after the page has finished loading (and the browser
  // is idle), so the optimised poster image is what paints first — the
  // largest contentful paint never waits on a video download.
  const [videoReady, setVideoReady] = useState(false);
  // The other slides' photos are fetched only once the page has loaded.
  const [pageLoaded, setPageLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onLoad = () => {
      setPageLoaded(true);
      if (videoAllowed(reduced)) timer = setTimeout(() => setVideoReady(true), 2500);
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      window.removeEventListener("load", onLoad);
      if (timer) clearTimeout(timer);
    };
  }, [reduced]);

  useEffect(() => {
    if (!videoReady) return;
    videoRef.current?.play().catch(() => {}); // autoplay can be refused (e.g. Low Power Mode) — the poster stays visible
  }, [active, videoReady]);

  useEffect(() => {
    if (reduced || !pageLoaded) return;
    const interval = setInterval(() => setActive((i) => (i + 1) % SLIDES.length), VIDEO_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [reduced, pageLoaded]);

  return (
    <section className="relative -mx-6 -mt-8 overflow-hidden rounded-b-3xl md:rounded-b-[2.5rem]">
      <div className="relative min-h-[560px] w-full md:h-[640px]">
        {/* Crossfading slides: an optimised photo for each (the first is the
            page's priority image), plus one video for the active slide only,
            mounted after the page has loaded. */}
        {SLIDES.map((slide, i) => (
          <div
            key={slide.video}
            className={`absolute inset-0 transition-opacity duration-[1500ms] ease-in-out ${i === active ? "opacity-100" : "opacity-0"}`}
            aria-hidden={i !== active}
          >
            {(i === 0 || pageLoaded) && (
              <Image
                src={slide.poster}
                alt=""
                fill
                priority={i === 0}
                fetchPriority={i === 0 ? "high" : "low"}
                sizes="100vw"
                quality={60}
                className="object-cover"
              />
            )}
            {videoReady && i === active && (
              <video
                key={slide.video}
                ref={videoRef}
                className="absolute inset-0 h-full w-full object-cover"
                poster={slide.poster}
                muted
                loop
                playsInline
                autoPlay
                preload="auto"
                aria-hidden="true"
              >
                {slide.webm && <source src={slide.webm} type="video/webm" />}
                <source src={slide.video} type="video/mp4" />
              </video>
            )}
          </div>
        ))}

        {/* Drifting colour orbs for extra depth/creativity over the video */}
        <div className={`absolute -left-20 -top-20 h-72 w-72 rounded-full bg-accent/30 blur-3xl ${reduced ? "" : "hero-orb"}`} aria-hidden="true" />
        <div
          className={`absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-white/20 blur-3xl ${reduced ? "" : "hero-orb"}`}
          style={{ animationDelay: "-7s" }}
          aria-hidden="true"
        />

        {/* Legibility gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10" aria-hidden="true" />

        {/* Foreground content */}
        <div className="relative flex min-h-full flex-col justify-end gap-6 p-6 pb-10 text-white md:h-full md:justify-center md:p-14">
          <div data-intro="headline">
            <p className="font-heading text-sm font-bold uppercase tracking-[0.2em] text-white/90">Travel, together</p>
            <RevealLines
              as="h1"
              className="font-display mt-3 max-w-3xl text-[2.6rem] font-semibold leading-[1.05] tracking-tight drop-shadow-sm md:text-7xl"
              lines={[
                "Go somewhere,",
                <Scribble key="together"><em className="italic">together.</em></Scribble>,
              ]}
            />
            <HandNote tone="white" arrow="none" className="mt-3 -rotate-2">we&apos;ll handle the boring bits</HandNote>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/90 md:text-lg">
              Treks, tours and pilgrimages across India and beyond. Pick a trip, bring your people, and see the whole
              cost before anyone picks up the phone.
            </p>
          </div>

          <div className="flex flex-wrap gap-3" data-intro="cta">
            <RollButton
              href="/tours"
              className="min-h-12 rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink-soft press-feedback hover:bg-white/90"
            >
              Find your trip
            </RollButton>
            <RollButton
              href="/my-socials"
              className="min-h-12 rounded-full border border-white/60 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur press-feedback hover:bg-white/20"
            >
              Plan with your group
            </RollButton>
          </div>

          <div className="max-w-3xl" data-intro="search">
            <SearchBar />
          </div>
        </div>

        {/* Slide indicator dots */}
        <div className="absolute bottom-3 right-4 z-10 flex gap-1.5 md:bottom-5 md:right-6">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.video}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show ${slide.label} background`}
              className="flex h-8 min-w-8 items-center justify-center"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === active ? "w-6 bg-white" : "w-1.5 bg-white/40"}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
