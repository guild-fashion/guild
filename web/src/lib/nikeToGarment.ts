import type { Garment } from "@/data/garments";
import { garmentImages, type LookPiece, type OrbitShoe, type RailGarment } from "@/data/nike";

/** Adapt a placeholder Nike item into the Garment shape the cart already understands. */
export function railToGarment(g: RailGarment): Garment {
  const img = garmentImages(g);
  return {
    id: `nike-${g.id}`, name: g.name, category: "Streetwear", price: g.price, mrp: Math.round(g.price * 1.25),
    colorName: "", colorHex: "#111", campaignFront: img.front, angles: img,
    description: "", details: [], sizes: g.sizes, fit: "", pairsWith: [],
  };
}

export function pieceToGarment(p: LookPiece): Garment {
  return {
    id: `nike-${p.url.split("/").pop()}`, name: p.name, category: p.vendor, price: p.price, mrp: Math.round(p.price * 1.25),
    colorName: "", colorHex: "#111", campaignFront: p.image, angles: { front: p.image, side: p.image, back: p.image },
    description: "", details: [], sizes: p.sizes, fit: "", pairsWith: [],
  };
}

export function shoeToGarment(s: OrbitShoe): Garment {
  return {
    id: `nike-${s.url.split("/").pop()}`, name: s.name, category: "Footwear", price: s.price, mrp: Math.round(s.price * 1.25),
    colorName: "", colorHex: "#111", campaignFront: s.image, angles: { front: s.image, side: s.image, back: s.image },
    description: "", details: [], sizes: s.sizes, fit: "", pairsWith: [],
  };
}
