"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { drop } from "@/lib/catalog";

const cm = (inches: number) => (inches * 2.54).toFixed(1);

/** The Guild measurement drawings, one size at a time, front or back. */
export function SizeChart({ guide = true }: { guide?: boolean }) {
  const [size, setSize] = useState(drop.sizes[0]);
  const [side, setSide] = useState<"front" | "back">("front");
  const m = drop.measurements[size];
  const rows = [
    ["Chest, all round", m.chest],
    ["Chest, laid flat", m.chest / 2],
    ["Shoulder to shoulder", m.shoulder],
    ["Length", m.length],
  ] as const;

  return (
    <div className="sw-chart">
      <div className="sw-chart-plate">
        <Image
          key={`${size}-${side}`}
          src={`/images/sinful-white/size/${size.toLowerCase()}-${side}.webp`}
          alt={`${drop.name} size ${size}, ${side}, with its measurements marked: chest ${m.chest} in, shoulder ${m.shoulder} in, length ${m.length} in`}
          width={864}
          height={1152}
          sizes="(min-width: 900px) 34rem, 92vw"
        />
      </div>
      <div>
        <div className="flex gap-2" role="group" aria-label="Size">
          {drop.sizes.map((s) => (
            <button key={s} type="button" className="sw-size sw-size-big" aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>
          ))}
        </div>
        <div className="mt-3 flex gap-2" role="group" aria-label="Side of the shirt">
          {(["front", "back"] as const).map((v) => (
            <button key={v} type="button" className="sw-side" aria-pressed={side === v} onClick={() => setSide(v)}>
              {v === "front" ? "Front" : "Back"}
            </button>
          ))}
        </div>
        <dl className="sw-measures" aria-live="polite">
          {rows.map(([name, inches]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{inches} in <span>{cm(inches)} cm</span></dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 max-w-sm text-sm leading-relaxed opacity-80">
          These are the shirt&apos;s own measurements, not your body&apos;s. Lay a shirt you like flat and compare.
        </p>
        {guide && <Link href="/size-guide" className="sw-more">How to measure</Link>}
      </div>
    </div>
  );
}
