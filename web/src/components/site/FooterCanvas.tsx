"use client";

import { useEffect, useRef } from "react";

/** Loads the scene only when the footer is about a screen away. */
export function FooterCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    const footer = host?.closest("footer");
    if (!host || !footer) return;
    let stop = () => {};
    let gone = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import("./footerScene").then((m) => {
        if (!gone) stop = m.footerScene(host, footer);
      });
    }, { rootMargin: "900px" });
    io.observe(footer);
    return () => {
      gone = true;
      io.disconnect();
      stop();
    };
  }, []);
  return <div ref={ref} className="foot-scene" aria-hidden />;
}
