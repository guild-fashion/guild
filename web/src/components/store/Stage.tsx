"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GARMENTS, type Garment } from "@/data/garments";
import { site, primaryOutlet, formatHours } from "@/lib/site";
import { formatINR } from "@/lib/api";
import { useCart } from "./CartContext";
import { HangingRail } from "./HangingRail";
import { ProductDrawer } from "./ProductDrawer";
import { MascotMoment } from "./MascotMoment";
import { Onboarding, hasSeenOnboarding } from "./Onboarding";
import { StageBackdrop } from "./StageBackdrop";

/** Home experience. CartProvider + CartDrawer are global (see StoreProviders). */
export function Stage() {
  const { open, itemCount } = useCart();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Garment | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // null = not decided yet (SSR / pre-hydration). Decided once on the client.
  const [intro, setIntro] = useState<"pending" | "show" | "skip">("pending");
  useEffect(() => {
    // Subscription-style: decision made in a callback after mount, not synchronously.
    const id = window.requestAnimationFrame(() => setIntro(hasSeenOnboarding() ? "skip" : "show"));
    return () => window.cancelAnimationFrame(id);
  }, []);
  const ready = intro === "skip";

  const handleSelect = useCallback((g: Garment) => {
    setMenuOpen(false);
    setSelected(g);
  }, []);
  const handleClose = useCallback(() => setSelected(null), []);

  return (
    <main className="relative flex h-dvh w-screen flex-col items-center overflow-hidden select-none" style={{ backgroundColor: "#1a1816" }}>
      <StageBackdrop />
      {intro === "show" && <Onboarding onDone={() => setIntro("skip")} />}

      {/* Top-right controls */}
      <div className="absolute right-5 top-5 z-30 flex items-center gap-2.5 md:right-10 md:top-8">
        <button
          onClick={open}
          aria-label={`Bag with ${itemCount} items`}
          className="group flex h-10 items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3.5 text-white shadow-lg backdrop-blur-md transition hover:bg-black/60"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="opacity-80 group-hover:opacity-100">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0" />
          </svg>
          <span className="text-xs font-semibold uppercase tracking-wider">Bag</span>
          {itemCount > 0 && (
            <span className="rounded-full bg-guild-red px-1.5 py-px text-[10px] font-bold leading-tight text-white">{itemCount}</span>
          )}
        </button>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          className="group flex h-10 w-10 flex-col items-end justify-center gap-1.5 rounded-full border border-white/15 bg-black/40 p-2 backdrop-blur-md transition hover:bg-black/60"
        >
          <span className={`h-[1.5px] bg-white transition-all duration-300 ${menuOpen ? "w-5 translate-y-[4.5px] rotate-45" : "w-5 group-hover:w-6"}`} />
          <span className={`h-[1.5px] bg-white transition-all duration-300 ${menuOpen ? "w-5 -translate-y-[3px] -rotate-45" : "w-3.5 group-hover:w-6"}`} />
        </button>
      </div>

      {/* Mobile hint */}
      <div className="pointer-events-none fixed bottom-[68px] z-20 rounded-full border border-white/20 bg-black/45 px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-white/90 backdrop-blur-md md:hidden">
        Swipe the rail to explore
      </div>

      {/* Hero */}
      <div className="relative z-10 flex w-full flex-col items-center">
        <div className="mt-[16vh] w-[46vw] max-w-[380px] md:mt-[18.5vh] md:w-[30vw]" style={{ filter: "drop-shadow(0 3px 12px rgba(0,0,0,.55))" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/logo-wordmark.png" alt={site.name} className="h-auto w-full" />
        </div>

        {/*
          Rail position per backdrop. The hook's top edge sits 9px above this
          container's top (card translateY(-23px), hook starts 14px into the 198px
          render). Rod centre per backdrop: mobile 36%, tablet 37%, desktop 40%.
          Target = rod centre + ~1.0% (rod underside) + 9px.
        */}
        <div className="absolute left-0 right-0 top-[calc(36vh-4px)] w-full md:top-[calc(37vh-4px)] xl:top-[calc(40vh-6px)]">
          {ready && (
            <HangingRail garments={GARMENTS} hoveredId={hoveredId} onHover={setHoveredId} onSelect={handleSelect} />
          )}
        </div>
      </div>

      {/* Peeking spider — idle ambient */}
      <div className="pointer-events-none absolute bottom-[44px] left-4 z-10 hidden w-24 opacity-90 md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/mascot/spider-peek.png" alt="" className="h-auto w-full" />
      </div>

      {/* Ticker */}
      <div className="absolute inset-x-0 bottom-0 z-20 h-[44px] overflow-hidden bg-guild-red text-white">
        <div className="animate-ticker flex h-full w-max items-center whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.3em]">
          {Array.from({ length: 2 }).map((_, i) => (
            <span key={i} className="flex">
              {Array.from({ length: 8 }).map((_, j) => (
                <span key={j} className="px-6">
                  Launch drop · up to 25% off <span className="mx-2 opacity-70">✦</span> {primaryOutlet.badge} · {primaryOutlet.label} · open daily {formatHours()} <span className="mx-2 opacity-70">✦</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <ProductDrawer garment={selected} onClose={handleClose} />
      <MascotMoment onSelect={handleSelect} />

      {/* Collection menu */}
      {menuOpen && (
        <div role="dialog" aria-modal="true" aria-label="Collection" className="fixed inset-0 z-50 flex justify-end">
          <button aria-label="Close menu" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-md" />
          <div className="relative flex w-full max-w-md flex-col justify-between border-l border-white/10 bg-guild-ink/95 p-8 text-guild-bone shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 pb-6">
                <span className="text-sm font-semibold tracking-[0.3em]">GUILD</span>
                <button onClick={() => setMenuOpen(false)} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-2 border-b border-white/10 pb-6">
                {[
                  { href: "/shop", label: "Shop all" },
                  { href: "/about", label: "About Guild" },
                  { href: "/contact", label: "Visit · Contact" },
                  { href: "/size-guide", label: "Size guide" },
                ].map((l) => (
                  <Link key={l.href} href={l.href} className="display text-2xl text-guild-bone/90 transition hover:text-guild-red-glow">
                    {l.label}
                  </Link>
                ))}
              </nav>
              <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">On the rail</p>
              <nav className="mt-3 flex flex-col gap-3">
                {GARMENTS.map((g) => (
                  <button key={g.id} onClick={() => handleSelect(g)} className="group flex w-full items-center justify-between py-0.5 text-left">
                    <span className="text-sm font-medium tracking-tight text-guild-bone/80 transition group-hover:text-guild-red-glow">{g.name}</span>
                    <span className="text-xs tabular-nums text-white/40">{formatINR(g.price)}</span>
                  </button>
                ))}
              </nav>
            </div>
            <div className="space-y-1 border-t border-white/10 pt-6 text-xs text-white/50">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-guild-red-glow">{primaryOutlet.badge}</p>
              <p>{primaryOutlet.address.street}</p>
              <p>{primaryOutlet.address.locality}, {primaryOutlet.address.region} {primaryOutlet.address.postalCode}</p>
              <p>Open daily {formatHours()}</p>
              <p className="pt-2"></p>
              <p>
                <a href={site.instagram} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-guild-red-glow">Instagram</a>
                {" · "}
                <a href={`mailto:${site.email}`} className="underline underline-offset-4 hover:text-guild-red-glow">Email</a>
              </p>
              <p className="pt-3 text-[10px] text-white/30">© {new Date().getFullYear()} {site.name}</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
