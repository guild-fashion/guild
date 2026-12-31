"use client";

import { useEffect, useRef } from "react";
import { drop } from "@/lib/catalog";

/** The shirt at the banyan at dawn. Drag it to turn it. */
export function ProductStage() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!;
    let stop = () => {};
    let gone = false;
    import("./productScene")
      .then((m) => m.productScene(el))
      .then((s) => {
        if (gone) s();
        else stop = s;
      })
      .catch((e) => process.env.NODE_ENV === "development" && console.error("[shirt]", e));
    return () => {
      gone = true;
      stop();
    };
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
