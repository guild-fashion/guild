import type { Category, MatchingOutfit, Product } from "./types";

/**
 * Thin fetch wrapper around the Django REST API.
 * Server Components call this directly; tag-based caching lets us
 * revalidate catalogue pages when the admin edits products.
 */
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api";

const MEDIA_BASE =
  process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://127.0.0.1:8000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function get<T>(
  path: string,
  init: { tags?: string[]; revalidate?: number } = {},
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: "application/json" },
    next: {
      tags: init.tags,
      revalidate: init.revalidate ?? 300,
    },
  });
  if (!res.ok) throw new ApiError(res.status, `GET ${path} -> ${res.status}`);
  return res.json() as Promise<T>;
}

/** DRF may paginate; normalise to an array. */
function unwrap<T>(data: T[] | { results: T[] }): T[] {
  return Array.isArray(data) ? data : data.results;
}

export const api = {
  categories: async () =>
    unwrap(await get<Category[] | { results: Category[] }>("/categories/", { tags: ["categories"] })),

  products: async () =>
    unwrap(await get<Product[] | { results: Product[] }>("/products/", { tags: ["products"] })),

  product: (id: number | string) =>
    get<Product>(`/products/${id}/`, { tags: ["products", `product-${id}`] }),

  matchingOutfits: async () =>
    unwrap(
      await get<MatchingOutfit[] | { results: MatchingOutfit[] }>("/matching-outfits/", {
        tags: ["matching-outfits"],
      }),
    ),
};

/** Django returns relative `/media/...` paths; make them absolute for next/image. */
export function mediaUrl(path: string | null | undefined): string {
  if (!path) return "/images/ui/placeholder-product.png";
  if (path.startsWith("http")) return path;
  return `${MEDIA_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
}

export const formatINR = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value));

/** Stable URL slug for product pages: /products/{id}-{slug} */
export const productSlug = (p: Pick<Product, "id" | "name">) =>
  `${p.id}-${p.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}`;

export const idFromSlug = (slug: string) => Number(slug.split("-")[0]);
