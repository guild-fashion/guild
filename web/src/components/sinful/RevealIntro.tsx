"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { REVEAL_SEEN } from "@/lib/revealGate";

export const REVEAL_DONE = "guild:reveal-done";

/** The launch-day film in front of the home page. lib/revealGate.ts decides when it shows. */
export function RevealIntro() {
  const video = useRef<HTMLVideoElement>(null);
  const done = useRef(false);
  const [leaving, setLeaving] = useState(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    try {
      sessionStorage.setItem(REVEAL_SEEN, "1");
    } catch {}
    delete document.documentElement.dataset.reveal;
    setLeaving(true);
    window.dispatchEvent(new Event(REVEAL_DONE));
    setTimeout(() => setLeaving(false), 750);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const v = video.current!;
    if (root.dataset.reveal === undefined) return;
    window.scrollTo(0, 0);
    let late = 0;
    let cap = 0;
    const start = () => {
      // Opened in a background tab: keep the film until someone is looking.
      if (document.hidden || late) return;
      // Two cuts of the same shot: a wide one, and one framed for a phone held upright.
      if (!v.src) v.src = innerWidth < innerHeight ? "/videos/sinful-reveal-m.mp4" : "/videos/sinful-reveal.mp4";
      // Slow connection: go straight in. Stalled halfway: do not trap anyone.
      late = window.setTimeout(() => v.currentTime < 0.05 && finish(), 3500);
      cap = window.setTimeout(finish, 11000);
      // Only a refusal to autoplay ends it. An interrupted play() is not one.
      v.play().catch((e: DOMException) => e.name === "NotAllowedError" && finish());
    };
    start();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    document.addEventListener("visibilitychange", start);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(late);
      clearTimeout(cap);
      document.removeEventListener("visibilitychange", start);
      window.removeEventListener("keydown", onKey);
    };
  }, [finish]);

  return (
    <div className={leaving ? "sw-reveal is-leaving" : "sw-reveal"} onClick={finish}>
      <video ref={video} muted playsInline preload="none" onEnded={finish} onError={() => video.current?.src && finish()} aria-label="An empty Sinful White shirt stands in the rain on a dark street. A spider comes down its thread and settles on the chest. The street lamp dies." />
      <button type="button">Skip</button>
    </div>
  );
}
