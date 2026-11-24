"use client";

import { useState } from "react";
import clsx from "clsx";

export function ProductGallery({ name, gallery }: { name: string; gallery: { label: string; src: string }[] }) {
  const [active, setActive] = useState(0);
  const current = gallery[active] ?? gallery[0];

  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse">
      <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_center,_#262626,_#141414_72%)]">
        <div className="aspect-[4/5] md:aspect-[3/4]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={current.src}
            src={current.src}
            alt={`${name} — ${current.label}`}
            className="product-render-enter h-full w-full object-contain p-6 drop-shadow-[0_24px_40px_rgba(0,0,0,0.55)] md:p-10"
          />
        </div>
      </div>

      {gallery.length > 1 && (
        <div className="flex gap-2 md:flex-col" role="tablist" aria-label="Product views">
          {gallery.map((g, i) => (
            <button
              key={g.label}
              role="tab"
              aria-selected={active === i}
              aria-label={`${g.label} view`}
              onClick={() => setActive(i)}
              className={clsx(
                "h-20 w-16 overflow-hidden rounded-lg border bg-white/5 transition md:h-24 md:w-20",
                active === i ? "border-guild-red" : "border-white/15 opacity-70 hover:opacity-100",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt="" className="h-full w-full object-contain p-1.5" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
