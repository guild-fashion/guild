"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { formatINR } from "@/lib/api";
import { GARMENTS, discountPercent, type Angle, type Garment } from "@/data/garments";
import { useCart } from "./CartContext";

interface Props {
  garment: Garment | null;
  onClose: () => void;
}

const ANGLES: { key: Angle; label: string }[] = [
  { key: "front", label: "Front" },
  { key: "side", label: "Side" },
  { key: "back", label: "Back" },
];

export function ProductDrawer({ garment, onClose }: Props) {
  return (
    <AnimatePresence>
      {garment && <DrawerBody key={garment.id} garment={garment} onClose={onClose} />}
    </AnimatePresence>
  );
}

function DrawerBody({ garment, onClose }: { garment: Garment; onClose: () => void }) {
  const { add, open, itemCount } = useCart();
  const [angle, setAngle] = useState<Angle>("front");
  const [size, setSize] = useState(garment.sizes[1] ?? garment.sizes[0]);
  const [added, setAdded] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const index = GARMENTS.findIndex((g) => g.id === garment.id) + 1;
  const src = angle === "front" ? garment.campaignFront : garment.angles[angle];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const handleAdd = () => {
    add(garment, size);
    setAdded(true);
    setTimeout(() => setAdded(false), 2400);
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${garment.name} details`}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto bg-guild-ink text-guild-bone lg:overflow-hidden"
    >
      {/* Stage backdrop, dimmed */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-30"
        // Dimmed Guild stage (batch 02) with the reference studio as fallback via layered backgrounds.
        style={{ backgroundImage: "url(/images/stage/stage-desktop-dim.jpg), url(/images/garments/stage-bg.jpg)" }}
      />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[linear-gradient(90deg,rgba(11,11,11,.75),rgba(11,11,11,.9))]" />

      {/* Breadcrumb */}
      <div className="relative z-10 flex items-center gap-3 px-6 pt-6 text-[11px] uppercase tracking-[0.24em] md:px-12 md:pt-8 lg:px-16">
        <span className="font-semibold">Guild</span>
        <span className="text-white/30">/</span>
        <span className="text-white/55">{garment.category}</span>
      </div>

      {/* Controls */}
      <div className="absolute right-5 top-4 z-40 flex items-center gap-2.5 md:right-10 md:top-6">
        {itemCount > 0 && (
          <button
            onClick={open}
            className="flex h-10 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 text-xs font-medium transition hover:bg-white/20"
          >
            <BagIcon />
            <span>Bag ({itemCount})</span>
          </button>
        )}
        <button
          onClick={onClose}
          aria-label="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-guild-bone"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Layout */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-64px)] w-full max-w-[1440px] flex-col px-5 py-8 md:px-12 lg:justify-center lg:px-16 lg:py-4">
        <div className="grid w-full grid-cols-1 items-center gap-5 lg:grid-cols-[78px_1fr_400px] lg:gap-8 xl:grid-cols-[90px_1fr_430px]">
          {/* Angle thumbnails */}
          <section aria-label="Angles" className="order-2 flex flex-row items-center justify-center gap-3 lg:order-1 lg:flex-col">
            {ANGLES.map(({ key, label }) => {
              const active = angle === key;
              return (
                <button
                  key={key}
                  onClick={() => setAngle(key)}
                  aria-pressed={active}
                  aria-label={`${label} view`}
                  className={clsx(
                    "relative flex h-[88px] w-[72px] items-center justify-center overflow-hidden rounded-lg transition lg:w-[68px]",
                    active
                      ? "border-2 border-guild-red bg-white/15 shadow-lg"
                      : "border border-white/20 bg-white/10 opacity-80 hover:border-white/60 hover:opacity-100",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={key === "front" ? garment.campaignFront : garment.angles[key]}
                    alt=""
                    draggable={false}
                    className="pointer-events-none h-full w-full select-none object-contain p-1.5"
                  />
                </button>
              );
            })}
          </section>

          {/* Hero */}
          <section aria-label="Garment" className="order-1 flex w-full flex-col items-center justify-center lg:order-2">
            <div className="mb-2 self-start text-[11px] uppercase tracking-[0.2em] text-white/60">
              {String(index).padStart(2, "0")} / {String(GARMENTS.length).padStart(2, "0")} — {garment.category}
            </div>
            <div className="relative flex h-[min(42vh,360px)] w-full max-w-[300px] items-center justify-center md:h-[min(55vh,520px)] md:max-w-[360px] lg:h-[min(66vh,620px)] lg:max-w-[390px]">
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-6 left-1/2 h-6 w-44 -translate-x-1/2 rounded-[50%] md:w-56"
                style={{
                  background: "radial-gradient(ellipse at center, rgba(0,0,0,.35) 0%, rgba(0,0,0,.1) 45%, transparent 70%)",
                  filter: "blur(8px)",
                }}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`${garment.id}-${angle}`}
                src={src}
                alt={`${garment.name} — ${angle}`}
                draggable={false}
                className="product-render-enter h-full w-full select-none object-contain drop-shadow-[0_24px_38px_rgba(0,0,0,0.5)]"
              />
            </div>
            <span className="mt-3 hidden text-[10px] uppercase tracking-[0.22em] text-white/40 lg:block">
              {garment.colorName}
            </span>
          </section>

          {/* Info card */}
          <section
            aria-label="Purchase"
            className="order-3 flex w-full flex-col rounded-2xl bg-guild-bone p-6 text-guild-black shadow-[0_28px_80px_rgba(0,0,0,0.45)] md:p-8"
          >
            <div className="mb-4 text-[10px] uppercase tracking-[0.23em] text-neutral-500">
              Guild &nbsp;/&nbsp; {garment.category}
            </div>
            <h1 className="display text-[26px] leading-tight md:text-[30px] lg:text-[32px]">{garment.name}</h1>

            <p className="mt-2 flex items-center gap-3 text-lg font-semibold tabular-nums md:text-xl">
              {formatINR(garment.price)}
              <span className="text-sm font-normal text-neutral-400 line-through">{formatINR(garment.mrp)}</span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-guild-red">
                -{discountPercent(garment)}%
              </span>
            </p>

            <p className="mt-3.5 text-xs leading-relaxed text-neutral-600 md:text-sm">{garment.description}</p>

            {/* Sizes */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">Size</span>
                <span className="text-[11px] text-neutral-400">True to size</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {garment.sizes.map((s) => {
                  const sel = size === s;
                  return (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      aria-pressed={sel}
                      className={clsx(
                        "flex h-9 min-w-[42px] items-center justify-center rounded-lg border px-3 text-xs font-medium transition",
                        sel
                          ? "border-guild-black bg-guild-black font-bold text-guild-bone"
                          : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400",
                      )}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CTA */}
            <div className="mt-6 flex flex-col gap-2">
              <button
                onClick={handleAdd}
                className={clsx(
                  "group flex w-full items-center justify-center gap-2.5 rounded-xl px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] transition",
                  added ? "bg-emerald-800 text-white" : "bg-guild-red text-white hover:bg-guild-red-deep",
                )}
              >
                {added ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    Added to bag
                  </>
                ) : (
                  <>
                    Add to bag · {formatINR(garment.price)}
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition group-hover:translate-x-1">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </>
                )}
              </button>
              {added && (
                <button onClick={open} className="w-full py-1.5 text-xs text-neutral-600 underline underline-offset-4 hover:text-black">
                  View bag ({itemCount}) →
                </button>
              )}
            </div>

            {/* Details accordion */}
            <div className="mt-6 border-t border-neutral-200/80 pt-4">
              <button
                onClick={() => setDetailsOpen((v) => !v)}
                aria-expanded={detailsOpen}
                className="group flex w-full items-center justify-between py-1 text-left"
              >
                <span className="text-xs font-medium uppercase tracking-wider text-neutral-800">Details & fit</span>
                <svg
                  width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  className={clsx("text-neutral-400 transition-transform", detailsOpen && "rotate-180")}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {detailsOpen && (
                <ul className="mt-2.5 space-y-1 text-xs leading-relaxed text-neutral-600">
                  {garment.details.map((d) => (
                    <li key={d} className="flex gap-2">
                      <span className="text-guild-red">•</span>
                      <span>{d}</span>
                    </li>
                  ))}
                  <li className="flex gap-2 border-t border-neutral-100 pt-1 text-neutral-500">
                    <span className="text-guild-red">•</span>
                    <span>Fit: {garment.fit}</span>
                  </li>
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </motion.div>
  );
}

function BagIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}
