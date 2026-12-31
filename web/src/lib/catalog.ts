/**
 * The catalogue is one shirt. It is bundled with the site (data/drop.ts), so
 * the store renders without the Django API and can never show a stand-in.
 */
import { SINFUL_WHITE, canBag } from "@/data/drop";
import type { Garment } from "@/data/garments";
import { formatINR } from "./api";

export const drop = SINFUL_WHITE;
export const dropPath = `/products/${drop.slug}`;
export const priceLabel = drop.price === null ? "Price announced at launch" : formatINR(drop.price);

export const dropGarment: Garment | null = canBag()
  ? {
      id: drop.slug,
      name: drop.name,
      price: drop.price as number,
      mrp: drop.mrp ?? (drop.price as number),
      image: drop.images.frontSmall,
    }
  : null;
