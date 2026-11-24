/**
 * Catalogue access with graceful degradation.
 *
 * Primary source: Django REST API (products, categories, matching outfits).
 * Fallback: the bundled demo garments in src/data/garments.ts, so the site
 * still renders (and builds on Vercel) if the API is unreachable.
 *
 * Everything downstream consumes `CatalogItem`, never the raw DRF shape.
 */
import { api, mediaUrl, ApiError } from "./api";
import { GARMENTS, type Garment } from "@/data/garments";
import type { Category, Product } from "./types";

export interface CatalogItem {
  /** URL key: `${id}-${slug}` for API products, the garment id for demo items */
  slug: string;
  id: string;
  source: "api" | "demo";
  name: string;
  category: { name: string; slug: string };
  price: number;
  mrp: number;
  description: string;
  /** Primary image, absolute URL or site-relative path */
  image: string;
  /** Extra angles if available (demo garments have them) */
  gallery: { label: string; src: string }[];
  sizes: { size: string; inStock: boolean }[];
  inStock: boolean;
  details: string[];
  fit?: string;
  /** IDs (same `id` field) of recommended pairings */
  pairsWith: string[];
}

export interface CatalogCategory {
  name: string;
  slug: string;
  count: number;
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/* ---------- adapters ---------- */

function fromProduct(p: Product, pairsById: Map<number, number[]>): CatalogItem {
  const sizes = p.variants?.length
    ? p.variants.map((v) => ({ size: v.size, inStock: v.quantity > 0 }))
    : p.sizes.split(",").map((s) => ({ size: s.trim(), inStock: p.stock > 0 }));
  return {
    slug: `${p.id}-${slugify(p.name)}`,
    id: String(p.id),
    source: "api",
    name: p.name,
    category: { name: p.category_name, slug: slugify(p.category_name) },
    price: Number(p.price),
    mrp: Number(p.actual_price) || Number(p.price),
    description: p.description,
    image: mediaUrl(p.image),
    gallery: [{ label: "Front", src: mediaUrl(p.image) }],
    sizes,
    inStock: sizes.some((s) => s.inStock),
    details: [],
    pairsWith: (pairsById.get(p.id) ?? []).map(String),
  };
}

function fromGarment(g: Garment): CatalogItem {
  return {
    slug: g.id,
    id: g.id,
    source: "demo",
    name: g.name,
    category: { name: g.category, slug: slugify(g.category) },
    price: g.price,
    mrp: g.mrp,
    description: g.description,
    image: g.campaignFront,
    gallery: [
      { label: "Front", src: g.campaignFront },
      { label: "Side", src: g.angles.side },
      { label: "Back", src: g.angles.back },
    ],
    sizes: g.sizes.map((size) => ({ size, inStock: true })),
    inStock: true,
    details: g.details,
    fit: g.fit,
    pairsWith: g.pairsWith,
  };
}

/* ---------- loaders ---------- */

async function loadFromApi(): Promise<{ items: CatalogItem[]; categories: CatalogCategory[] }> {
  const [products, categories, matches] = await Promise.all([
    api.products(),
    api.categories(),
    api.matchingOutfits().catch(() => []),
  ]);

  const pairs = new Map<number, number[]>();
  for (const m of matches) {
    pairs.set(m.shirt, [...(pairs.get(m.shirt) ?? []), m.bottom]);
    pairs.set(m.bottom, [...(pairs.get(m.bottom) ?? []), m.shirt]);
  }

  const items = products.map((p) => fromProduct(p, pairs));
  const counts = new Map<string, number>();
  for (const it of items) counts.set(it.category.slug, (counts.get(it.category.slug) ?? 0) + 1);

  const cats: CatalogCategory[] = categories
    .filter((c: Category) => c.is_published)
    .map((c) => ({ name: c.name, slug: c.slug, count: counts.get(slugify(c.name)) ?? 0 }));

  return { items, categories: cats };
}

function loadDemo(): { items: CatalogItem[]; categories: CatalogCategory[] } {
  const items = GARMENTS.map(fromGarment);
  const counts = new Map<string, CatalogCategory>();
  for (const it of items) {
    const c = counts.get(it.category.slug) ?? { ...it.category, count: 0 };
    c.count++;
    counts.set(it.category.slug, c);
  }
  return { items, categories: [...counts.values()] };
}

/**
 * Single entry point. Memoised per request by Next's fetch cache (the API
 * layer sets tags/revalidate), so calling it from several components is cheap.
 */
export async function getCatalog() {
  try {
    const data = await loadFromApi();
    if (data.items.length > 0) return { ...data, source: "api" as const };
    return { ...loadDemo(), source: "demo" as const };
  } catch (err) {
    if (!(err instanceof ApiError) && process.env.NODE_ENV === "development") {
      console.warn("[catalog] API unreachable, using demo garments:", (err as Error).message);
    }
    return { ...loadDemo(), source: "demo" as const };
  }
}

export async function getItemBySlug(slug: string) {
  const { items } = await getCatalog();
  // Accept exact slug, bare numeric id ("12"), or id-prefix ("12-anything").
  const idPart = slug.split("-")[0];
  return (
    items.find((i) => i.slug === slug) ??
    items.find((i) => i.id === slug) ??
    items.find((i) => i.id === idPart) ??
    null
  );
}

/**
 * The cart stores `Garment` objects (shared with the stage). Convert a catalog
 * item so API products can be added to the same bag.
 */
export function toGarment(item: CatalogItem): Garment {
  const front = item.gallery.find((g) => g.label === "Front")?.src ?? item.image;
  return {
    id: item.id,
    name: item.name,
    category: item.category.name,
    price: item.price,
    mrp: item.mrp,
    colorName: "",
    colorHex: "#232323",
    campaignFront: item.image,
    angles: {
      front,
      side: item.gallery.find((g) => g.label === "Side")?.src ?? front,
      back: item.gallery.find((g) => g.label === "Back")?.src ?? front,
    },
    description: item.description,
    details: item.details,
    sizes: item.sizes.filter((s) => s.inStock).map((s) => s.size),
    fit: item.fit ?? "",
    pairsWith: item.pairsWith,
  };
}

export async function getPairings(item: CatalogItem, limit = 3) {
  const { items } = await getCatalog();
  const direct = item.pairsWith
    .map((id) => items.find((i) => i.id === id))
    .filter((x): x is CatalogItem => !!x);
  if (direct.length >= limit) return direct.slice(0, limit);
  // Pad with same-category or any other items.
  const rest = items.filter((i) => i.id !== item.id && !direct.includes(i));
  return [...direct, ...rest].slice(0, limit);
}
