"use client";

import { useCallback, useRef } from "react";
import type { Garment } from "@/data/garments";
import { GarmentCard } from "./GarmentCard";

interface Props {
  garments: Garment[];
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (g: Garment) => void;
}

const HYSTERESIS = 14; // px stickiness so the active garment doesn't flicker at boundaries
const ACTIVATE_WITHIN = 75; // px from a slot centre to count as hovering it
const PUSH_BASE = 52; // px the immediate neighbours move
const PUSH_DECAY = 0.54; // each further neighbour moves 54% of the previous

/**
 * The rail. Desktop: proximity hover across the whole rack (not per-element
 * hover, which jitters when garments overlap). Neighbours part to make space.
 * Mobile: horizontal scroll-snap, tap to open.
 */
export function HangingRail({ garments, hoveredId, onHover, onSelect }: Props) {
  const rackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hoveredIndex = garments.findIndex((g) => g.id === hoveredId);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "touch") return;
      const rack = rackRef.current;
      if (!rack) return;

      const rect = rack.getBoundingClientRect();
      if (e.clientY < rect.top - 30 || e.clientY > rect.bottom + 60) {
        if (hoveredId !== null) onHover(null);
        return;
      }

      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < garments.length; i++) {
        const el = itemRefs.current[i];
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const raw = Math.abs(e.clientX - (r.left + r.width / 2));
        const adjusted = garments[i].id === hoveredId ? raw - HYSTERESIS : raw;
        if (adjusted < bestDist) {
          bestDist = adjusted;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        const el = itemRefs.current[bestIdx];
        if (el) {
          const r = el.getBoundingClientRect();
          if (Math.abs(e.clientX - (r.left + r.width / 2)) < ACTIVATE_WITHIN) {
            const id = garments[bestIdx].id;
            if (id !== hoveredId) onHover(id);
            return;
          }
        }
      }
      if (hoveredId !== null) onHover(null);
    },
    [garments, hoveredId, onHover],
  );

  return (
    <div
      ref={rackRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => onHover(null)}
      className="scrollbar-none relative mx-auto w-full max-w-[960px] touch-pan-x select-none snap-x snap-mandatory overflow-x-auto md:snap-none md:overflow-visible"
    >
      <div className="flex w-max flex-col items-center pl-[calc(50vw-126px)] pr-[calc(50vw-42px)] md:w-full md:px-4">
        <div className="relative flex items-start justify-start md:justify-center">
          {garments.map((garment, idx) => {
            const isHovered = hoveredId === garment.id;
            let translateX = 0;
            let zIndex = 20 + idx;
            if (hoveredIndex !== -1) {
              if (isHovered) {
                zIndex = 50;
              } else {
                const dist = Math.abs(idx - hoveredIndex);
                const push = Math.round(PUSH_BASE * Math.pow(PUSH_DECAY, dist - 1));
                translateX = idx < hoveredIndex ? -push : push;
              }
            }
            return (
              <GarmentCard
                key={garment.id}
                garment={garment}
                isHovered={isHovered}
                translateX={translateX}
                zIndex={zIndex}
                onClick={() => onSelect(garment)}
                setRef={(el) => {
                  itemRefs.current[idx] = el;
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
