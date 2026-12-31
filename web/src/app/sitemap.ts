import type { MetadataRoute } from "next";
import { drop, dropPath } from "@/lib/catalog";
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

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: absoluteUrl(r.path),
    lastModified: now,
    changeFrequency: r.freq,
    priority: r.priority,
  }));

  entries.push({
    url: absoluteUrl(dropPath),
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.9,
    images: [absoluteUrl(drop.images.share)],
  });

  return entries;
}
