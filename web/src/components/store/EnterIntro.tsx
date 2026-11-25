"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const SEEN = "guild_enter_v1";
export function hasEntered(): boolean {
  try { return sessionStorage.getItem(SEEN) === "1"; } catch { return true; }
}

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Opening screen. The logo never moves. The space around it does.
 *
 *  0.0s  black
 *  0.2s  a 1px red line draws across the centre
 *  0.7s  the line splits: two shutters part top/bottom, revealing a lit void
 *        behind — the wordmark is already there, sharp, centred
 *  1.4s  depth: faint floor grid slides under, a soft red haze breathes
 *  2.2s  the wordmark dims to a watermark, the stage behind fades up
 *  3.1s  overlay lifts
 */
export function EnterIntro({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLeaving(true), 3100);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!leaving) return;
    try { sessionStorage.setItem(SEEN, "1"); } catch {}
    const t = setTimeout(onDone, 900);
    return () => clearTimeout(t);
  }, [leaving, onDone]);

  const skip = () => setLeaving(true);

  return (
    <AnimatePresence>
      {!leaving && (
        <motion.div
          key="enter"
          className="fixed inset-0 z-[90] cursor-pointer overflow-hidden bg-[#050505]"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: EASE }}
          onClick={skip}
          aria-label="Entering Guild"
        >
          {/* behind the shutters: the Guild room (batch 02 render). Slow push-in = you step inside. */}
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.0 }}
            animate={{ opacity: 1, scale: 1.08 }}
            transition={{ opacity: { delay: 0.7, duration: 1.0, ease: EASE }, scale: { delay: 0.7, duration: 3.4, ease: [0.3, 0, 0.2, 1] } }}
          >
            <picture>
              <source media="(min-aspect-ratio: 1/1)" srcSet="/images/onboarding/room-bg-landscape.png" />
              <img src="/images/onboarding/room-bg.png" alt="" className="h-full w-full object-cover" draggable={false} />
            </picture>
            {/* keep it dim so the mark reads; red haze from the floor */}
            <div className="absolute inset-0 bg-black/55" />
            <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 80% 50% at 50% 70%, rgba(193,18,31,.28), transparent 70%)" }} />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_40%,_rgba(0,0,0,.8))]" />
          </motion.div>

          {/* top + bottom shutters: black panels that part from a centre seam */}
          <motion.div
            className="absolute inset-x-0 top-0 bg-[#050505]"
            initial={{ height: "50%" }}
            animate={{ height: "0%" }}
            transition={{ delay: 0.7, duration: 1.3, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.div
            className="absolute inset-x-0 bottom-0 bg-[#050505]"
            initial={{ height: "50%" }}
            animate={{ height: "0%" }}
            transition={{ delay: 0.7, duration: 1.3, ease: [0.76, 0, 0.24, 1] }}
          />

          {/* the seam: a red hairline that draws, then becomes the shutter edge, then fades */}
          <motion.div
            className="absolute left-1/2 top-1/2 h-px -translate-x-1/2 -translate-y-1/2 bg-guild-red"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: ["0%", "100%", "100%", "100%"], opacity: [0, 1, 1, 0] }}
            transition={{ delay: 0.2, duration: 1.9, times: [0, 0.28, 0.6, 1], ease: EASE }}
            style={{ boxShadow: "0 0 18px rgba(255,42,58,.9), 0 0 60px rgba(193,18,31,.5)" }}
          />

          {/* wordmark — stationary. Appears sharp as the shutters clear it, then dims to a watermark. */}
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.div
              className="w-[46vw] max-w-[520px]"
              initial={{ opacity: 0, filter: "blur(10px)" }}
              animate={{ opacity: [0, 1, 1, 1], filter: ["blur(10px)", "blur(0px)", "blur(0px)", "blur(0px)"] }}
              transition={{ delay: 0.85, duration: 2.1, times: [0, 0.3, 0.8, 1], ease: EASE }}
              style={{ filter: "drop-shadow(0 0 32px rgba(255,42,58,.35)) drop-shadow(0 6px 40px rgba(0,0,0,.8))" }}
            >
              <img src="/images/brand/logo-wordmark.png" alt="Guild" className="h-auto w-full select-none" draggable={false} />
            </motion.div>
          </div>

          {/* light sweep across the mark */}
          <motion.div
            className="pointer-events-none absolute inset-0"
            initial={{ x: "-120%", opacity: 0 }}
            animate={{ x: ["-120%", "120%"], opacity: [0, 0.5, 0] }}
            transition={{ delay: 1.6, duration: 1.0, ease: [0.65, 0, 0.35, 1] }}
            style={{ background: "linear-gradient(100deg, transparent 40%, rgba(255,255,255,.35) 50%, transparent 60%)", mixBlendMode: "soft-light" }}
          />

          {/* tagline */}
          <motion.p
            className="absolute inset-x-0 top-[58%] text-center text-[10px] font-semibold uppercase tracking-[0.42em] text-white/60"
            initial={{ opacity: 0, letterSpacing: "0.2em" }}
            animate={{ opacity: [0, 1, 1, 0], letterSpacing: ["0.2em", "0.42em", "0.42em", "0.6em"] }}
            transition={{ delay: 1.5, duration: 1.6, times: [0, 0.3, 0.7, 1], ease: EASE }}
          >
            Streetwear that hits different
          </motion.p>

          <button
            onClick={(e) => { e.stopPropagation(); skip(); }}
            className="absolute bottom-6 right-6 z-10 rounded-full border border-white/15 bg-black/50 px-4 py-2 text-[10px] uppercase tracking-[0.25em] text-white/60 backdrop-blur-md transition hover:text-white/90"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
