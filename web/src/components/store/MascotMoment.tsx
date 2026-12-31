"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCart } from "./CartContext";

/** The spider shows up for a few seconds after something lands in the bag. */
export function MascotMoment() {
  const { lastAdded, dismissLastAdded, open, isOpen } = useCart();

  // Auto-dismiss: clear the cart's lastAdded after a delay. Visibility is derived
  // from lastAdded itself, so no mirrored state is needed.
  useEffect(() => {
    if (!lastAdded) return;
    const t = setTimeout(dismissLastAdded, 7000);
    return () => clearTimeout(t);
  }, [lastAdded, dismissLastAdded]);

  const visible = lastAdded !== null && !isOpen;

  const hide = dismissLastAdded;

  return (
    <AnimatePresence>
      {visible && lastAdded && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
          className="pointer-events-none fixed inset-x-0 bottom-[60px] z-[55] flex justify-center px-4"
        >
          <div className="pointer-events-auto relative flex w-full max-w-md items-end gap-3">
            {/* Speech card */}
            <div className="relative flex-1 rounded-2xl border border-white/10 bg-guild-ink p-4 text-guild-bone shadow-[0_18px_40px_rgba(0,0,0,0.5)]">
              <button
                onClick={hide}
                aria-label="Dismiss"
                className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-neutral-400 hover:bg-white/5 hover:text-white"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
              <p className="pr-6 text-sm font-semibold leading-snug">It is yours now.</p>
              <p className="mt-0.5 text-xs text-guild-ash">
                {lastAdded.garment.name} · {lastAdded.size} added.
              </p>

              <button
                onClick={() => {
                  hide();
                  open();
                }}
                className="mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-guild-red-glow underline underline-offset-4"
              >
                Open bag
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
