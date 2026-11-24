/**
 * Demo catalogue for the stage experience.
 *
 * The 7 garments + 3-angle cutouts come from the Delta Archive reference build
 * (deltaarchive-source). They are stand-ins until real Guild stock is shot —
 * the plan is: photograph each real item once, then generate side/back/campaign
 * angles with Codex using the same cutout style (see docs/image-prompts/batch-02).
 *
 * Shape intentionally mirrors what we'll need from the Django API later
 * (Product + variants + MatchingOutfit via `pairsWith`).
 */

export type Angle = "front" | "side" | "back";

export interface Garment {
  id: string;
  name: string;
  /** Guild category label shown in UI */
  category: string;
  /** Selling price in INR (after discount) */
  price: number;
  /** MRP in INR, shown struck-through */
  mrp: number;
  colorName: string;
  colorHex: string;
  /** Hi-res 2:3 front render for PDP hero */
  campaignFront: string;
  angles: Record<Angle, string>;
  description: string;
  details: string[];
  sizes: string[];
  fit: string;
  /** IDs of garments the spider suggests after this one is added to the bag */
  pairsWith: string[];
}

const g = (slug: string) => ({
  campaignFront: `/images/garments/${slug}-campaignFront.webp`,
  angles: {
    side: `/images/garments/${slug}-side.png`,
    front: `/images/garments/${slug}-front.png`,
    back: `/images/garments/${slug}-back.png`,
  } satisfies Record<Angle, string>,
});

export const GARMENTS: Garment[] = [
  {
    id: "varsity-jacket",
    name: "Archive Varsity Jacket",
    category: "Outerwear",
    price: 4999,
    mrp: 6499,
    colorName: "Forest Green / Bone",
    colorHex: "#1B382B",
    ...g("varsity-jacket"),
    description:
      "Heavyweight Melton wool body with off-white leather sleeves. Chainstitch chest monogram, dual welt pockets and custom snap hardware.",
    details: [
      "Heavyweight 650gsm Melton wool body",
      "Cream leather sleeves",
      "Chainstitch chest embroidery",
      "Striped ribbed trims and collar",
      "Oxidised snap front closure",
    ],
    sizes: ["S", "M", "L", "XL"],
    fit: "Relaxed boxy streetwear silhouette with dropped shoulders",
    pairsWith: ["heavyweight-hoodie", "shadow-plaid"],
  },
  {
    id: "heavyweight-hoodie",
    name: "Loopback Heavyweight Hoodie",
    category: "Hoodies",
    price: 2299,
    mrp: 2999,
    colorName: "Oatmeal Melange",
    colorHex: "#D5CBB2",
    ...g("heavyweight-hoodie"),
    description:
      "500gsm loopback cotton fleece. Double-layer crossover hood, kangaroo pocket and flatlock reinforced seams.",
    details: [
      "500gsm heavyweight loopback French terry",
      "Double-layer crossover hood",
      "Bar-tacked kangaroo pocket",
      "Heavy 1x1 rib cuffs and hem",
      "Pre-shrunk garment wash",
    ],
    sizes: ["XS", "S", "M", "L", "XL"],
    fit: "Oversized boxy drape with structured shoulder line",
    pairsWith: ["varsity-jacket", "chore-jacket"],
  },
  {
    id: "chore-jacket",
    name: "Canvas Chore Work Jacket",
    category: "Jackets",
    price: 3999,
    mrp: 5199,
    colorName: "Camel Tan / Chocolate",
    colorHex: "#9E6938",
    ...g("chore-jacket"),
    description:
      "14oz washed duck canvas with a dark brown corduroy collar. Antiqued brass buttons, dual patch pockets and an interior chest pocket.",
    details: [
      "14oz washed duck cotton canvas",
      "Corduroy spread collar",
      "Antiqued brass shank buttons",
      "Triple-needle stress points",
      "Dual patch pockets + interior chest pocket",
    ],
    sizes: ["S", "M", "L", "XL"],
    fit: "Utilitarian workwear cut for easy layering",
    pairsWith: ["heavyweight-hoodie", "piped-pullover"],
  },
  {
    id: "piped-pullover",
    name: "Retro Sport Piped Pullover",
    category: "Fleece",
    price: 2799,
    mrp: 3699,
    colorName: "Midnight Navy / Ice White",
    colorHex: "#1A2942",
    ...g("piped-pullover"),
    description:
      "Bonded thermal fleece with white micro-piping. Ribbed crew collar, raglan sleeves and a clean athletic silhouette.",
    details: [
      "Double-faced 380gsm bonded micro-fleece",
      "Continuous white edge piping",
      "Ribbed crew collar, raglan sleeves",
      "Piping along shoulder and cuff",
      "Substantial ribbed cuffs and hem",
    ],
    sizes: ["S", "M", "L", "XL"],
    fit: "Athletic through the chest with room in the arms",
    pairsWith: ["chore-jacket", "shadow-plaid"],
  },
  {
    id: "mohair-cardigan",
    name: "Brushed Mohair Striped Cardigan",
    category: "Knitwear",
    price: 3299,
    mrp: 4299,
    colorName: "Olive / Ecru / Black",
    colorHex: "#3B4D3C",
    ...g("mohair-cardigan"),
    description:
      "Mohair-alpaca blend with a brushed high-pile surface. Deep V-neck, chunky tortoiseshell buttons and horizontal stripes.",
    details: [
      "Brushed mohair and alpaca blend",
      "Deep V-neck with wide rib placket",
      "Chunky tortoiseshell-style buttons",
      "Dropped shoulder construction",
      "Soft fuzzy halo handfeel",
    ],
    sizes: ["S", "M", "L", "XL"],
    fit: "Slouchy oversized fit with relaxed sleeve drape",
    pairsWith: ["shadow-plaid", "chunky-knit"],
  },
  {
    id: "chunky-knit",
    name: "Chunky Fisherman Cable Knit",
    category: "Knitwear",
    price: 3399,
    mrp: 4499,
    colorName: "Oxblood Burgundy",
    colorHex: "#4A1521",
    ...g("chunky-knit"),
    description:
      "3-gauge Aran wool blend in deep burgundy. Honeycomb cable patterns, thick ribbed crew collar and raglan shoulders.",
    details: [
      "3-gauge wool and merino blend",
      "Honeycomb and rope cable motifs",
      "Double-thick ribbed crew neck",
      "Seamless tubular body",
      "Heat-retaining, water-resistant fibres",
    ],
    sizes: ["S", "M", "L", "XL"],
    fit: "Substantial chunky silhouette with natural drape",
    pairsWith: ["mohair-cardigan", "varsity-jacket"],
  },
  {
    id: "shadow-plaid",
    name: "Shadow Plaid Wool Overshirt",
    category: "Shirts",
    price: 2599,
    mrp: 3399,
    colorName: "Charcoal / Heather Grey",
    colorHex: "#303030",
    ...g("shadow-plaid"),
    description:
      "10oz brushed wool-flannel in a muted shadow plaid. Dual flap chest pockets, camp collar, curved hem and corozo buttons.",
    details: [
      "10oz brushed wool-cotton shadow plaid",
      "Gradient ombre check",
      "Dual flap chest pockets",
      "Corozo nut buttons",
      "Curved shirttail hem",
    ],
    sizes: ["S", "M", "L", "XL"],
    fit: "Straight overshirt cut, layers over hoodies",
    pairsWith: ["heavyweight-hoodie", "piped-pullover"],
  },
];

export const garmentById = (id: string) => GARMENTS.find((x) => x.id === id);

export const discountPercent = (x: Pick<Garment, "price" | "mrp">) =>
  Math.round((1 - x.price / x.mrp) * 100);
