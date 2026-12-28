import type { MetadataRoute } from "next";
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

/**
 * Pre-launch sitemap: static routes only.
 *
 * Category and product URLs are deliberately NOT listed here. They are built
 * from the API at build time, and on this branch the API is unreachable from
 * the Vercel builder, so stale slugs (e.g. /shop/bottom) were being published
 * and then served as 404s. Submitting 404s suppresses trust in the whole
 * sitemap. Restore the catalogue loop on main when the API is deployed.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return STATIC_ROUTES.map((r) => ({
    url: absoluteUrl(r.path),
    lastModified: now,
    changeFrequency: r.freq,
    priority: r.priority,
  }));
}
