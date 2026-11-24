import type { MetadataRoute } from "next";
import { api, productSlug } from "@/lib/api";
import { absoluteUrl } from "@/lib/site";

const STATIC_ROUTES: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, freq: "daily" },
  { path: "/shop", priority: 0.9, freq: "daily" },
  { path: "/about", priority: 0.6, freq: "monthly" },
  { path: "/contact", priority: 0.7, freq: "monthly" },
  { path: "/size-guide", priority: 0.4, freq: "yearly" },
  { path: "/faq", priority: 0.4, freq: "monthly" },
  { path: "/policies/shipping", priority: 0.3, freq: "yearly" },
  { path: "/policies/returns", priority: 0.3, freq: "yearly" },
  { path: "/policies/privacy", priority: 0.2, freq: "yearly" },
  { path: "/policies/terms", priority: 0.2, freq: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: absoluteUrl(r.path),
    lastModified: now,
    changeFrequency: r.freq,
    priority: r.priority,
  }));

  // Catalogue — fail soft so the sitemap still serves if the API is down.
  try {
    const [categories, products] = await Promise.all([api.categories(), api.products()]);
    for (const c of categories.filter((c) => c.is_published)) {
      entries.push({
        url: absoluteUrl(`/shop/${c.slug}`),
        lastModified: new Date(c.updated_at),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
    for (const p of products) {
      entries.push({
        url: absoluteUrl(`/products/${productSlug(p)}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
        images: p.image ? [absoluteUrl(p.image)] : undefined,
      });
    }
  } catch {
    // API unreachable at build time — static routes only.
  }

  return entries;
}
