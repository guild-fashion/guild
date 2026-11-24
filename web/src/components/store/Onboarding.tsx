"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export const ONBOARD_SEEN_KEY = "guild_onboarded_v1";

export function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARD_SEEN_KEY) === "1";
  } catch {
    return true; // storage blocked — don't trap the user in an intro they can't dismiss again
  }
}

type Phase = "drop" | "reveal" | "done";

/**
 * First-visit intro, mobile-first.
 *
 *  0.0s  black. Wordmark fades in at top.
 *  0.5s  a red thread extends from under the wordmark; the spider rides it down.
 *  1.6s  spider lands, pauses, looks at you.
 *  2.1s  the room irises open behind; three garments swing in on hangers.
 *  3.4s  everything slides up and out — the real stage is underneath.
 *
 * Skippable at any time. The parent decides whether to mount this at all
 * (see `hasSeenOnboarding`), so this component always plays when rendered.
 */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>("drop");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("reveal"), 2100);
    const t2 = setTimeout(() => setPhase("done"), 3400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (phase !== "done") return;
    try {
      localStorage.setItem(ONBOARD_SEEN_KEY, "1");
    } catch {}
    // Let the exit animation run before unmounting the parent gate.
    const t = setTimeout(onDone, 700);
    return () => clearTimeout(t);
  }, [phase, onDone]);

  const revealed = phase !== "drop";

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="onboarding"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[80] overflow-hidden bg-guild-black"
          aria-label="Welcome to Guild"
        >
          {/* Room reveal */}
          <motion.div
            className="absolute inset-0"
            initial={{ clipPath: "circle(0% at 50% 42%)", opacity: 0 }}
            animate={revealed ? { clipPath: "circle(120% at 50% 42%)", opacity: 1 } : {}}
            transition={{ duration: 0.9, ease: [0.2, 0.85, 0.25, 1] }}
          >
            <picture>
              {/* Landscape twin from batch 02; portrait original is the fallback and always exists */}
              <source media="(min-aspect-ratio: 1/1)" srcSet="/images/onboarding/room-bg-landscape.png" />
              <img
                src="/images/onboarding/room-bg.png"
                alt=""
                className="h-full w-full object-cover"
                onError={(e) => {
                  // If the landscape source 404s the <img> errors; drop sources so the portrait loads.
                  const pic = e.currentTarget.parentElement;
                  pic?.querySelectorAll("source").forEach((s) => s.remove());
                  e.currentTarget.src = "/images/onboarding/room-bg.png";
                }}
              />
            </picture>
            <div className="absolute inset-0 bg-black/30" />

            {/* Garments swing in on the rail; left and right of the spider, never behind it */}
            {[
              { src: "/images/onboarding/hanging-shirt.png", left: "14%", delay: 0.15, rot: -6 },
              { src: "/images/onboarding/hanging-hoodie.png", left: "50%", delay: 0.3, rot: 3, back: true },
              { src: "/images/onboarding/hanging-pants.png", left: "86%", delay: 0.45, rot: -3 },
            ].map((g) => (
              <motion.img
                key={g.src}
                src={g.src}
                alt=""
                initial={{ y: -300, opacity: 0, rotate: g.rot * 2 }}
                animate={revealed ? { y: 0, opacity: g.back ? 0.55 : 1, rotate: g.rot } : {}}
                transition={{ type: "spring", stiffness: 140, damping: 14, delay: g.delay }}
                className="absolute top-[20%] w-[30vw] max-w-[170px] -translate-x-1/2 drop-shadow-[0_18px_30px_rgba(0,0,0,0.6)] md:top-[22%] md:w-[16vw]"
                style={{ left: g.left, transformOrigin: "50% 6%", zIndex: g.back ? 0 : 1 }}
              />
            ))}
          </motion.div>

          {/*
            Wordmark + thread + spider share one wrapper so the thread can be
            positioned relative to the wordmark's own little spider (which lives
            at ~84% x / 86% y of the PNG). The big spider descends from that spot.
          */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute left-1/2 top-[10%] w-[66vw] max-w-[380px] -translate-x-1/2"
          >
            {/*
              Crop the wordmark to just the letters (the PNG has the mini spider
              at bottom-right and transparent padding). Letters occupy roughly
              x 10–90%, y 10–75% of the 1600x520 asset.
            */}
            <div className="overflow-hidden" style={{ aspectRatio: "1600 / 350" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/brand/logo-wordmark.png"
                alt="Guild"
                className="h-auto w-full"
                style={{ transform: "translateY(-6%)" }}
              />
            </div>

            {/*
              Thread drops from under the "D" on desktop; on phones the wordmark
              is nearly full-width so we hang from the "L" to keep the spider on-screen.
            */}
            <div className="absolute left-[64%] top-[95%] md:left-[86%]">
              <div className="animate-thread-sway flex flex-col items-center" style={{ transformOrigin: "50% 0%" }}>
                <motion.div
                  className="w-[2px] bg-guild-red"
                  initial={{ height: 0 }}
                  animate={{ height: revealed ? "22vh" : "18vh" }}
                  transition={{ duration: 1.1, ease: [0.3, 0.1, 0.2, 1], delay: 0.5 }}
                />
                <motion.img
                  src="/images/mascot/spider-hang.png"
                  alt=""
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.5 }}
                  className="w-[34vw] max-w-[170px]"
                  style={{
                    // Asset's own thread occupies the top ~46%; crop so our CSS thread continues cleanly.
                    // 46% of the asset's height (1536px tall, 2:3 aspect) = 69% of its width. Overlap 1px so there is no gap.
                    clipPath: "inset(46% 0 0 0)",
                    marginTop: "calc(-69% - 1px)",
                  }}
                />
              </div>
            </div>
          </motion.div>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: revealed ? 1 : 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="display absolute inset-x-0 bottom-[16%] text-center text-[clamp(1.6rem,8vw,3rem)] text-guild-bone"
          >
            Streetwear
            <br />
            <span className="text-guild-red">for everyone</span>
          </motion.p>

          <button
            onClick={() => setPhase("done")}
            className="absolute bottom-6 right-6 rounded-full border border-white/20 bg-black/40 px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-white/80 backdrop-blur-md transition hover:bg-black/60"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
