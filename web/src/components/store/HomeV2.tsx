"use client";

import { useCallback } from "react";
import { useCart } from "./CartContext";
import { MobileStories } from "@/components/stories/MobileStories";
import { SceneRail } from "@/components/rail/SceneRail";
import { Runway } from "@/components/runway/Runway";
import { ShoeOrbit } from "@/components/orbit/ShoeOrbit";
import { HeroCarousel } from "@/components/hero/HeroCarousel";
import { pieceToGarment, railToGarment, shoeToGarment } from "@/lib/nikeToGarment";
import type { LookPiece, OrbitShoe, RailGarment } from "@/data/nike";

/**
 * dev2 home — the Nikey reference, Guildified.
 *   stories (mobile) → scene rail → try the look → shoe orbit → hero carousel
 * Everything adds to the existing cart (CartDrawer + MascotMoment are global).
 */
export function HomeV2() {
  const { add } = useCart();
  const addRail = useCallback((g: RailGarment, size: string) => add(railToGarment(g), size), [add]);
  const addPiece = useCallback((p: LookPiece, size: string) => add(pieceToGarment(p), size), [add]);
  const addShoe = useCallback((s: OrbitShoe, size: string) => add(shoeToGarment(s), size), [add]);

  return (
    <main className="bg-guild-black">
      <MobileStories onAdd={addPiece} />
      <SceneRail onAdd={addRail} />
      <Runway onAdd={addPiece} />
      <ShoeOrbit onAdd={addShoe} />
      <HeroCarousel />
    </main>
  );
}
