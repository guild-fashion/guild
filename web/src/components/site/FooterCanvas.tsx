"use client";

import { useEffect, useRef } from "react";
import { keepAlive } from "@/lib/gl";

/** Loads the scene only when the footer is about a screen away. */
export function FooterCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    const footer = host?.closest("footer");
    if (!host || !footer) return;
    let stop = () => {};
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      stop = keepAlive(async (lost) => (await import("./footerScene")).footerScene(host, footer, lost));
    }, { rootMargin: "900px" });
    io.observe(footer);
    return () => {
      io.disconnect();
      stop();
    };
  }, []);
  return <div ref={ref} className="foot-scene" aria-hidden />;
}
