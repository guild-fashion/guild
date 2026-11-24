"use client";

import { formatINR } from "@/lib/api";
import type { Garment } from "@/data/garments";
import clsx from "clsx";

interface Props {
  garment: Garment;
  isHovered: boolean;
  translateX: number;
  zIndex: number;
  onClick: () => void;
  setRef: (el: HTMLDivElement | null) => void;
}

const EASE = "cubic-bezier(0.2, 0.85, 0.25, 1)";

/**
 * One garment hanging on the rail.
 * The PNG cutouts already include a hanger hook; the hook sits ~24px from the
 * top of the 198px render, so every transform anchors at `50% 24px` so the
 * garment swings from the hook rather than its centre.
 */
export function GarmentCard({ garment, isHovered, translateX, zIndex, onClick, setRef }: Props) {
  return (
    <div
      ref={setRef}
      role="button"
      tabIndex={0}
      aria-label={`View ${garment.name}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      style={{ zIndex }}
      className="group relative flex w-[84px] flex-shrink-0 cursor-pointer select-none snap-center flex-col items-center outline-none focus-visible:ring-2 focus-visible:ring-guild-bone"
    >
      {/* Floor shadow */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 z-0 rounded-[50%]"
        style={{
          top: 305,
          width: isHovered ? 176 : 96,
          height: isHovered ? 28 : 18,
          transform: `translateX(-50%) translateX(${translateX}px)`,
          opacity: isHovered ? 0.4 : 0.24,
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.32) 45%, rgba(0,0,0,0) 75%)",
          filter: isHovered ? "blur(12px)" : "blur(9px)",
          transition: `width .35s ${EASE}, height .35s ${EASE}, opacity .35s ease, transform .36s ${EASE}, filter .35s ease`,
        }}
      />

      {/* Garment container: spread + lift */}
      <div
        className="relative flex w-[198px] min-w-[198px] flex-shrink-0 items-center justify-center will-change-transform"
        style={{
          transform: `translateX(${translateX}px) translateY(-23px) scale(${isHovered ? 1.03 : 1})`,
          transformOrigin: "50% 24px",
          transition: `transform .36s ${EASE}`,
        }}
      >
        {/* Pendulum */}
        <div
          className={clsx("relative h-full w-full will-change-transform", isHovered && "animate-subtle-sway")}
          style={{
            transformOrigin: "50% 24px",
            ...(isHovered ? {} : { transform: "rotate(0deg)", transition: "transform .45s ease-out" }),
          }}
        >
          {/* 3D turn */}
          <div
            className="relative flex h-full w-full items-center justify-center"
            style={{ perspective: 900, filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.38))" }}
          >
            {/* Side (resting) */}
            {/* eslint-disable-next-line @next/next/no-img-element -- transparent cutouts with CSS 3D transforms; next/image wrapper interferes with transform-origin */}
            <img
              src={garment.angles.side}
              alt=""
              draggable={false}
              className="pointer-events-none h-auto w-full select-none object-contain"
              style={{
                transformOrigin: "50% 24px",
                transform: isHovered ? "rotateY(30deg) scale(0.96)" : "rotateY(0deg) scale(1)",
                opacity: isHovered ? 0 : 1,
                visibility: isHovered ? "hidden" : "visible",
                transition: isHovered
                  ? "transform .24s cubic-bezier(0.4,0,0.2,1), opacity .16s ease-out, visibility 0s .24s"
                  : `transform .32s ${EASE}, opacity .24s ease-in, visibility 0s`,
              }}
            />
            {/* Front (hover) */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={garment.angles.front}
              alt={garment.name}
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
              style={{
                transformOrigin: "50% 24px",
                transform: isHovered ? "rotateY(0deg) scale(1)" : "rotateY(-30deg) scale(0.96)",
                opacity: isHovered ? 1 : 0,
                visibility: isHovered ? "visible" : "hidden",
                transition: isHovered
                  ? `transform .35s ${EASE}, opacity .24s ease-in, visibility 0s`
                  : "transform .24s cubic-bezier(0.4,0,0.2,1), opacity .16s ease-out, visibility 0s .24s",
              }}
            />
          </div>
        </div>
      </div>

      {/* Hover tag */}
      <div
        className={clsx(
          "pointer-events-none absolute -bottom-12 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-guild-ink/90 px-3.5 py-1 text-guild-bone shadow-xl backdrop-blur-md transition-all duration-300",
          isHovered ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-95 opacity-0",
        )}
      >
        <span className="text-[11px] font-medium tracking-wide">{garment.name}</span>
        <span className="text-[10px] text-white/30">•</span>
        <span className="text-[11px] font-semibold tabular-nums text-guild-red-glow">{formatINR(garment.price)}</span>
      </div>
    </div>
  );
}
