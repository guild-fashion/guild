"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export const ONBOARD_SEEN_KEY = "guild_onboarded_v1";

export function hasSeenOnboarding(): boolean {
  try {
    // sessionStorage: shows once per tab session, resets on close
    return sessionStorage.getItem(ONBOARD_SEEN_KEY) === "1";
  } catch {
    return true; // storage blocked — don't trap the user
  }
}

type Phase = "black" | "logo" | "drop" | "reveal" | "done";

/**
 * Opening screen — plays every session (sessionStorage).
 *
 *  0.0s  pitch black.
 *  0.3s  GUILD wordmark punches in (scale 1.1 → 1, opacity).
 *  1.0s  red thread extends down; spider descends.
 *  2.0s  spider pauses, eyes catch light.
 *  2.4s  room irises open; garments swing in; tagline types in.
 *  4.0s  everything sweeps up — real stage underneath.
 *
 * Tap anywhere or hit Skip to jump to the stage.
 */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>("black");

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase("logo"), 300),
      setTimeout(() => setPhase("drop"), 1000),
      setTimeout(() => setPhase("reveal"), 2400),
      setTimeout(() => setPhase("done"), 4000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (phase !== "done") return;
    try {
      sessionStorage.setItem(ONBOARD_SEEN_KEY, "1");
    } catch {}
    const t = setTimeout(onDone, 800);
    return () => clearTimeout(t);
  }, [phase, onDone]);

  const skip = () => setPhase("done");
  const logoVisible = phase !== "black";
  const spiderVisible = phase === "drop" || phase === "reveal";
  const revealed = phase === "reveal";

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="onboarding"
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[80] cursor-pointer overflow-hidden bg-guild-black"
          aria-label="Welcome to Guild"
          onClick={skip}
        >
          {/* Vignette glow — subtle red pulse behind everything */}
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: revealed ? 0.4 : 0.15 }}
            transition={{ duration: 1.5 }}
            style={{
              background: "radial-gradient(ellipse 60% 50% at 50% 40%, #c1121f 0%, transparent 70%)",
            }}
          />

          {/* Room reveal */}
          <motion.div
            className="absolute inset-0"
            initial={{ clipPath: "circle(0% at 50% 42%)", opacity: 0 }}
            animate={revealed ? { clipPath: "circle(130% at 50% 42%)", opacity: 1 } : {}}
            transition={{ duration: 1.1, ease: [0.2, 0.85, 0.25, 1] }}
          >
            <picture>
              <source media="(min-aspect-ratio: 1/1)" srcSet="/images/onboarding/room-bg-landscape.png" />
              <img
                src="/images/onboarding/room-bg.png"
                alt=""
                className="h-full w-full object-cover"
                onError={(e) => {
                  const pic = e.currentTarget.parentElement;
                  pic?.querySelectorAll("source").forEach((s) => s.remove());
                  e.currentTarget.src = "/images/onboarding/room-bg.png";
                }}
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/50" />

            {/* Garments swing in — staggered spring */}
            {[
              { src: "/images/onboarding/hanging-shirt.png", left: "14%", delay: 0.1, rot: -8 },
              { src: "/images/onboarding/hanging-hoodie.png", left: "50%", delay: 0.25, rot: 4, back: true },
              { src: "/images/onboarding/hanging-pants.png", left: "86%", delay: 0.4, rot: -4 },
            ].map((g) => (
              <motion.img
                key={g.src}
                src={g.src}
                alt=""
                initial={{ y: -400, opacity: 0, rotate: g.rot * 2.5 }}
                animate={revealed ? { y: 0, opacity: g.back ? 0.5 : 1, rotate: g.rot } : {}}
                transition={{ type: "spring", stiffness: 120, damping: 12, delay: g.delay }}
                className="absolute top-[20%] w-[30vw] max-w-[170px] -translate-x-1/2 drop-shadow-[0_20px_40px_rgba(0,0,0,0.7)] md:top-[22%] md:w-[16vw]"
                style={{ left: g.left, transformOrigin: "50% 6%", zIndex: g.back ? 0 : 1 }}
              />
            ))}
          </motion.div>

          {/* Wordmark + spider assembly */}
          <motion.div
            initial={{ opacity: 0, scale: 1.15 }}
            animate={logoVisible ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-1/2 top-[10%] w-[66vw] max-w-[380px] -translate-x-1/2"
          >
            <div className="overflow-hidden" style={{ aspectRatio: "1600 / 350" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/brand/logo-wordmark.png"
                alt="Guild"
                className="h-auto w-full"
                style={{ transform: "translateY(-6%)" }}
              />
            </div>

            {/* Thread + spider */}
            <div className="absolute left-[64%] top-[95%] md:left-[86%]">
              <div className="animate-thread-sway flex flex-col items-center" style={{ transformOrigin: "50% 0%" }}>
                <motion.div
                  className="w-[2px] bg-guild-red"
                  initial={{ height: 0 }}
                  animate={{ height: spiderVisible || revealed ? (revealed ? "24vh" : "18vh") : 0 }}
                  transition={{ duration: 1.0, ease: [0.3, 0.1, 0.2, 1] }}
                />
                <motion.img
                  src="/images/mascot/spider-hang.png"
                  alt=""
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={spiderVisible || revealed ? { opacity: 1, scale: revealed ? 1.05 : 1 } : {}}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="w-[34vw] max-w-[170px]"
                  style={{
                    clipPath: "inset(46% 0 0 0)",
                    marginTop: "calc(-69% - 1px)",
                  }}
                />
              </div>
            </div>
          </motion.div>

          {/* Tagline — staggered word reveal */}
          <div className="absolute inset-x-0 bottom-[14%] flex flex-col items-center gap-1 md:bottom-[16%]">
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={revealed ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
              className="display text-center text-[clamp(1.8rem,9vw,3.4rem)] leading-[1.1] text-guild-bone"
            >
              Streetwear that
            </motion.p>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={revealed ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.4, ease: "easeOut" }}
              className="display text-center text-[clamp(1.8rem,9vw,3.4rem)] leading-[1.1] text-guild-red"
            >
              hits different
            </motion.p>
          </div>

          {/* Skip — small, bottom-right */}
          <button
            onClick={(e) => { e.stopPropagation(); skip(); }}
            className="absolute bottom-6 right-6 z-10 rounded-full border border-white/15 bg-black/50 px-4 py-2 text-[10px] uppercase tracking-[0.25em] text-white/60 backdrop-blur-md transition hover:bg-black/70 hover:text-white/90"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
