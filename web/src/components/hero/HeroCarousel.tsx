"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import { HERO_SLIDES } from "@/data/nike";

/** Full-bleed 2-slide hero — "New Season. No Limits." Bottom of the dev2 home. */
export function HeroCarousel({ interval = 6000 }: { interval?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setTimeout(() => setI((k) => (k + 1) % HERO_SLIDES.length), interval); return () => clearTimeout(t); }, [i, interval]);

  return (
    <section className="relative h-[80vh] min-h-[480px] w-full overflow-hidden bg-guild-black" aria-label="New season">
      {HERO_SLIDES.map((s, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={k} src={s.image} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ease-[cubic-bezier(.16,1,.3,1)]" style={{ opacity: k === i ? 1 : 0, transform: k === i ? "scale(1)" : "scale(1.04)", transitionProperty: "opacity, transform" }} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30" />
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-guild-red-glow">Guild · first outlet · Kinnigoli</p>
        <h2 className="display text-[clamp(2.6rem,8vw,6rem)] text-guild-bone">{HERO_SLIDES[i].title}</h2>
        <Link href="/shop" className="mt-8 inline-flex items-center gap-2 rounded-full bg-guild-red px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-guild-red-deep">
          Shop the drop
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
      </div>
      <div className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 gap-2">
        {HERO_SLIDES.map((_, k) => <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className="h-[2px] rounded-full bg-white/30 transition-all" style={{ width: k === i ? 40 : 14, backgroundColor: k === i ? "#c1121f" : undefined }} />)}
      </div>
    </section>
  );
}
