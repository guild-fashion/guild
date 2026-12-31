"use client";

import { useEffect, useRef } from "react";
import { drop } from "@/lib/catalog";
import { keepAlive } from "@/lib/gl";

/** The shirt at the banyan at dawn. Drag it to turn it. */
export function ProductStage() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!;
    return keepAlive(async (lost) => (await import("./productScene")).productScene(el, lost));
  }, []);
  return (
    <figure className="sw-figure">
      <div ref={host} className="sw-product">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={drop.images.front}
          alt={`${drop.name}, front: cream boxy cropped long-sleeve shirt, full button front, black spider hanging from a thread on the left chest`}
          width={1100}
          height={1079}
          fetchPriority="high"
        />
      </div>
      <figcaption>The shirt in 3D. Drag it round to see the back.</figcaption>
    </figure>
  );
}
