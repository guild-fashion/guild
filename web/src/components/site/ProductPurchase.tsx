"use client";

import { useState } from "react";
import clsx from "clsx";
import { formatINR } from "@/lib/api";
import type { CatalogItem } from "@/lib/catalog";
import type { Garment } from "@/data/garments";
import { useCart } from "@/components/store/CartContext";

interface Props {
  item: CatalogItem;
  garment: Garment;
  /** Pre-resolved pairings for the mascot (so API products work too) */
  suggestions: Garment[];
}

export function ProductPurchase({ item, garment, suggestions }: Props) {
  const { add, open, itemCount } = useCart();
  const firstInStock = item.sizes.find((s) => s.inStock)?.size ?? item.sizes[0]?.size ?? "M";
  const [size, setSize] = useState(firstInStock);
  const [added, setAdded] = useState(false);

  const canBuy = item.inStock && item.sizes.some((s) => s.size === size && s.inStock);

  const handleAdd = () => {
    if (!canBuy) return;
    add(garment, size, 1, suggestions);
    setAdded(true);
    setTimeout(() => setAdded(false), 2400);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-guild-ash">Size</span>
        <a href="/size-guide" className="text-[11px] text-guild-ash underline underline-offset-4 hover:text-guild-bone">
          Size guide
        </a>
      </div>
      <div className="flex flex-wrap gap-2">
        {item.sizes.map((s) => {
          const sel = size === s.size;
          return (
            <button
              key={s.size}
              onClick={() => setSize(s.size)}
              disabled={!s.inStock}
              aria-pressed={sel}
              className={clsx(
                "relative flex h-10 min-w-[48px] items-center justify-center rounded-lg border px-3 text-xs font-semibold transition",
                !s.inStock && "cursor-not-allowed opacity-40 line-through",
                sel
                  ? "border-guild-bone bg-guild-bone text-guild-black"
                  : "border-white/15 bg-white/5 text-guild-bone hover:border-white/40",
              )}
            >
              {s.size}
            </button>
          );
        })}
      </div>

      <button
        onClick={handleAdd}
        disabled={!canBuy}
        className={clsx(
          "mt-6 flex w-full items-center justify-center gap-2.5 rounded-xl px-6 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition",
          !canBuy && "cursor-not-allowed bg-white/10 text-guild-ash",
          canBuy && (added ? "bg-emerald-700 text-white" : "bg-guild-red text-white hover:bg-guild-red-deep"),
        )}
      >
        {!item.inStock ? "Sold out" : added ? "Added to bag" : `Add to bag · ${formatINR(item.price)}`}
      </button>

      {added && (
        <button onClick={open} className="mt-2 w-full py-1.5 text-xs text-guild-ash underline underline-offset-4 hover:text-guild-bone">
          View bag ({itemCount}) →
        </button>
      )}

      <p className="mt-5 text-xs leading-relaxed text-guild-ash">
        Try it on in-store in Kinnigoli, or order online with delivery across India. Easy size exchanges within 7 days.
      </p>
    </div>
  );
}
