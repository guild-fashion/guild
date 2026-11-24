"use client";

import { useState } from "react";

/**
 * Responsive stage backdrop.
 *
 * Prefers Guild-owned renders from image batch 02 (`/images/stage/*`), one per
 * breakpoint so the rod lines up with the rail. Until those exist, each
 * breakpoint falls back to the Delta Archive reference studio photo.
 *
 * Implemented as three absolutely positioned <img>s toggled by Tailwind
 * breakpoints; each one swaps to the fallback on its own 404.
 */
const FALLBACK = "/images/garments/stage-bg.jpg";

const LAYERS = [
  { src: "/images/stage/stage-mobile.jpg", className: "md:hidden", pos: "center 36%" },
  { src: "/images/stage/stage-tablet.jpg", className: "hidden md:block xl:hidden", pos: "center 37%" },
  { src: "/images/stage/stage-desktop.jpg", className: "hidden xl:block", pos: "center 38%" },
];

export function StageBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {LAYERS.map((l) => (
        <Layer key={l.src} {...l} />
      ))}
      {/* Vignette so the wordmark and tags always read */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_55%,_rgba(0,0,0,0.45))]" />
    </div>
  );
}

function Layer({ src, className, pos }: { src: string; className: string; pos: string }) {
  const [current, setCurrent] = useState(src);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt=""
      draggable={false}
      onError={() => current !== FALLBACK && setCurrent(FALLBACK)}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
      style={{ objectPosition: current === FALLBACK ? "center center" : pos }}
    />
  );
}
