import Link from "next/link";
import { formatINR } from "@/lib/api";
import type { CatalogItem } from "@/lib/catalog";

export function ProductCard({ item, priority = false }: { item: CatalogItem; priority?: boolean }) {
  const off = item.mrp > item.price ? Math.round((1 - item.price / item.mrp) * 100) : 0;
  return (
    <Link
      href={`/products/${item.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-guild-ink/60 transition hover:border-white/25"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-[radial-gradient(ellipse_at_center,_#232323,_#161616_70%)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.image}
          alt={item.name}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-contain p-5 transition duration-500 group-hover:scale-[1.04] md:p-7"
        />
        {off > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-guild-red px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">
            -{off}%
          </span>
        )}
        {!item.inStock && (
          <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-guild-bone">
            Sold out
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <p className="text-[10px] uppercase tracking-[0.2em] text-guild-ash">{item.category.name}</p>
        <h3 className="text-sm font-semibold leading-snug text-guild-bone">{item.name}</h3>
        <p className="mt-auto flex items-baseline gap-2 pt-2 text-sm">
          <span className="font-semibold tabular-nums text-guild-bone">{formatINR(item.price)}</span>
          {off > 0 && <span className="text-xs tabular-nums text-guild-ash line-through">{formatINR(item.mrp)}</span>}
        </p>
      </div>
    </Link>
  );
}
