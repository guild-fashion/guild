import Link from "next/link";
import clsx from "clsx";
import type { CatalogCategory, CatalogItem } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";

export function CategoryChips({ categories, active }: { categories: CatalogCategory[]; active?: string }) {
  const all = [{ name: "All", slug: "", count: categories.reduce((n, c) => n + c.count, 0) }, ...categories.filter((c) => c.count > 0)];
  return (
    <nav aria-label="Categories" className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
      {all.map((c) => {
        const isActive = (active ?? "") === c.slug;
        return (
          <Link
            key={c.slug || "all"}
            href={c.slug ? `/shop/${c.slug}` : "/shop"}
            className={clsx(
              "flex-shrink-0 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition",
              isActive
                ? "border-guild-red bg-guild-red text-white"
                : "border-white/15 bg-white/5 text-guild-bone/80 hover:border-white/40",
            )}
          >
            {c.name} <span className="ml-1 opacity-60">{c.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function ProductGrid({ items, emptyLabel = "Nothing here yet." }: { items: CatalogItem[]; emptyLabel?: string }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/mascot/spider-think.png" alt="" className="h-32 w-32 object-contain opacity-80" />
        <p className="text-sm text-guild-ash">{emptyLabel}</p>
        <Link href="/shop" className="text-xs uppercase tracking-widest text-guild-red-glow underline underline-offset-4">
          Back to all pieces
        </Link>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
      {items.map((it, i) => (
        <ProductCard key={it.id} item={it} priority={i < 4} />
      ))}
    </div>
  );
}
