/**
 * Placeholder catalogue for the dev2 home page.
 *
 * Everything here is lifted 1:1 from the Nike "Nikey" Shopify reference so the
 * new sections can be judged on interaction, not on content. Nothing is decided
 * on the Guild side yet; swap the data (and the files in /public/images/nike)
 * once real stock is photographed. Prices converted to rough INR equivalents.
 */

export type Angle = "side" | "front" | "back";

export interface RailGarment {
  id: string;
  name: string;
  price: number;
  /** Which face the garment turns to on hover (Blazzer shows its back print) */
  face: "front" | "back";
  /** Intrinsic image sizes (w/h) — needed so the rail can size slots before images load */
  dims: Record<Angle, [number, number]>;
  sizes: string[];
  url: string;
}

const G = (slug: string): Record<Angle, string> => ({
  side: `/images/nike/garments/${slug}-side.webp`,
  front: `/images/nike/garments/${slug}-front.webp`,
  back: `/images/nike/garments/${slug}-back.webp`,
});

export const garmentImages = (g: RailGarment) => G(g.id);

const SIZES = ["S", "M", "L", "XL"];

export const RAIL_GARMENTS: RailGarment[] = [
  { id: "blazzer", name: "Blazzer", price: 16499, face: "back", dims: { side: [525, 1500], front: [923, 1500], back: [956, 1500] }, sizes: SIZES, url: "/products/blazzer" },
  { id: "hoodie", name: "Hoodie", price: 16499, face: "front", dims: { side: [459, 1500], front: [1082, 1500], back: [1084, 1500] }, sizes: SIZES, url: "/products/hoodie" },
  { id: "hoodie-black", name: "Hoodie Black", price: 16499, face: "front", dims: { side: [431, 1508], front: [1125, 1508], back: [1128, 1508] }, sizes: SIZES, url: "/products/hoodie-black" },
  { id: "sweatshirt", name: "Sweatshirt", price: 16499, face: "front", dims: { side: [383, 1500], front: [1033, 1500], back: [1035, 1500] }, sizes: SIZES, url: "/products/sweatshirt" },
  { id: "sweatshirt-plus", name: "Sweatshirt Plus", price: 16499, face: "front", dims: { side: [501, 1500], front: [984, 1500], back: [1067, 1500] }, sizes: SIZES, url: "/products/sweatshirt-plus" },
  { id: "tshirt", name: "Tshirt", price: 16499, face: "front", dims: { side: [396, 1500], front: [1066, 1500], back: [1077, 1500] }, sizes: SIZES, url: "/products/tshirt" },
];

/** The reference rail repeats garments to fill the rod — same order here (15 hangers). */
export const RAIL_ORDER: string[] = [
  "blazzer", "hoodie", "hoodie-black", "sweatshirt", "sweatshirt-plus", "tshirt",
  "hoodie", "blazzer", "hoodie", "sweatshirt", "blazzer", "sweatshirt-plus", "hoodie", "blazzer", "sweatshirt-plus",
];

/* ------------------------------------------------------------------ */
/*  Try the Look                                                       */
/* ------------------------------------------------------------------ */

export interface LookPiece {
  name: string;
  vendor: string;
  price: number;
  image: string;
  url: string;
  sizes: string[];
  tag?: string;
}
export interface Look {
  name: string;
  image: string;
  /** pin positions as % of the model figure, one per piece (index-aligned) */
  pins: [number, number][];
  pieces: LookPiece[];
}

const SHOE_SIZES = ["40", "41", "42", "43", "44", "45", "46"];
const P = {
  jordan: { name: "Air Jordan 12 Retro", vendor: "Nikey", price: 12399, image: "/images/nike/products/air-jordan-12.png", url: "/products/air-jordan-12", sizes: SHOE_SIZES },
  tatum: { name: "Tatum 5 Orbit", vendor: "Nikey", price: 12399, image: "/images/nike/products/tatum-5-orbit.png", url: "/products/tatum-5-orbit", sizes: SHOE_SIZES },
  luka: { name: "Luka 5", vendor: "Nikey", price: 12399, image: "/images/nike/products/luka-5.png", url: "/products/luka-5", sizes: SHOE_SIZES },
  tshirt: { name: "Tshirt", vendor: "Nike", price: 16499, image: "/images/nike/garments/tshirt-front.webp", url: "/products/tshirt", sizes: SIZES },
  sweatshirt: { name: "Sweatshirt", vendor: "Nike", price: 16499, image: "/images/nike/garments/sweatshirt-front.webp", url: "/products/sweatshirt", sizes: SIZES },
  sweatshirtPlus: { name: "Sweatshirt Plus", vendor: "Nike", price: 16499, image: "/images/nike/garments/sweatshirt-plus-front.webp", url: "/products/sweatshirt-plus", sizes: SIZES },
  hoodie: { name: "Hoodie", vendor: "Nike", price: 16499, image: "/images/nike/garments/hoodie-front.webp", url: "/products/hoodie", sizes: SIZES },
  hoodieBlack: { name: "Hoodie Black", vendor: "Nike", price: 16499, image: "/images/nike/garments/hoodie-black-front.webp", url: "/products/hoodie-black", sizes: SIZES },
} satisfies Record<string, LookPiece>;

export const LOOKS: Look[] = [
  { name: "The City Edit", image: "/images/nike/looks/look-1.webp", pins: [[47, 27], [48, 58], [45, 96]], pieces: [P.jordan, P.tshirt, P.sweatshirt] },
  { name: "Gallery Opening", image: "/images/nike/looks/look-2.webp", pins: [[50, 28], [48, 58], [45, 88]], pieces: [P.tatum, { ...P.hoodieBlack, tag: "New" }, P.tshirt] },
  { name: "Gallery Opening", image: "/images/nike/looks/look-3.webp", pins: [[50, 28], [48, 58], [45, 88]], pieces: [P.sweatshirtPlus, { ...P.tatum, tag: "New" }, P.tshirt] },
  { name: "Studio Day", image: "/images/nike/looks/look-4.webp", pins: [[50, 28], [48, 58], [45, 88]], pieces: [P.hoodieBlack, P.jordan, P.tshirt] },
  { name: "Studio Day", image: "/images/nike/looks/look-5.webp", pins: [[50, 28], [48, 58], [45, 88]], pieces: [P.sweatshirt, P.tatum, P.tshirt] },
  { name: "Studio Day", image: "/images/nike/looks/look-6.webp", pins: [[50, 28], [48, 58], [45, 88]], pieces: [P.hoodie, P.luka, P.tshirt] },
];

/* ------------------------------------------------------------------ */
/*  Shoe orbit                                                         */
/* ------------------------------------------------------------------ */

export interface OrbitShoe {
  name: string;
  price: number;
  image: string;
  url: string;
  sizes: string[];
}

export const ORBIT_SHOES: OrbitShoe[] = [
  { name: "Air Jordan 12 Retro", price: 12399, image: "/images/nike/shoes/orbit-1.png", url: "/products/air-jordan-12", sizes: SHOE_SIZES },
  { name: "Luka 5", price: 12399, image: "/images/nike/shoes/orbit-2.png", url: "/products/luka-5", sizes: SHOE_SIZES },
  { name: "Tatum 5 Orbit", price: 12399, image: "/images/nike/shoes/orbit-3.png", url: "/products/tatum-5-orbit", sizes: SHOE_SIZES },
  { name: "Air Jordan 12 Retro", price: 12399, image: "/images/nike/shoes/orbit-4.png", url: "/products/air-jordan-12", sizes: SHOE_SIZES },
  { name: "Luka 5", price: 12399, image: "/images/nike/shoes/orbit-5.png", url: "/products/luka-5", sizes: SHOE_SIZES },
  { name: "Tatum 5 Orbit", price: 12399, image: "/images/nike/shoes/orbit-6.png", url: "/products/tatum-5-orbit", sizes: SHOE_SIZES },
  { name: "Luka 5", price: 12399, image: "/images/nike/shoes/orbit-7.png", url: "/products/luka-5", sizes: SHOE_SIZES },
];

/* ------------------------------------------------------------------ */
/*  Mobile stories                                                     */
/* ------------------------------------------------------------------ */

export interface Story {
  id: string;
  label: string;
  image: string;
  seconds: number;
  products: LookPiece[];
}

export const STORIES: Story[] = [
  { id: "s1", label: "New arrivals", image: "/images/nike/stories/story-1.jpg", seconds: 5, products: [P.luka] },
  { id: "s2", label: "New arrivals", image: "/images/nike/stories/story-2.jpg", seconds: 5, products: [P.jordan] },
  { id: "s3", label: "New arrivals", image: "/images/nike/stories/story-3.webp", seconds: 5, products: [P.sweatshirt, P.jordan] },
  { id: "s4", label: "New arrivals", image: "/images/nike/stories/story-4.avif", seconds: 5, products: [P.hoodie] },
  { id: "s5", label: "New arrivals", image: "/images/nike/stories/story-5.webp", seconds: 5, products: [P.hoodieBlack] },
  { id: "s6", label: "New arrivals", image: "/images/nike/stories/story-2.jpg", seconds: 5, products: [P.tatum] },
];

/* ------------------------------------------------------------------ */
/*  Bottom hero carousel                                               */
/* ------------------------------------------------------------------ */

export const HERO_SLIDES = [
  { image: "/images/nike/hero/slide-1.avif", title: "New Season. No Limits." },
  { image: "/images/nike/hero/slide-2.webp", title: "New Season. No Limits." },
];
