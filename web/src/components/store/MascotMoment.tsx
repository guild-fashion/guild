"use client";

import { useEffect, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { formatINR } from "@/lib/api";
import { garmentById, type Garment } from "@/data/garments";
import { useCart } from "./CartContext";

const LINES = [
  "Wow — that was a brilliant choice.",
  "Okay, you've got taste.",
  "That one's a Kinnigoli favourite.",
  "Strong pick. Let's finish the fit.",
  "Eight legs, one opinion: yes.",
];

interface Props {
  onSelect: (g: Garment) => void;
}

/**
 * Appears for a few seconds after an add-to-cart. The spider celebrates and
 * points at 2 garments that pair with what was just added (rule-based via
 * `pairsWith`; later this maps to the Django MatchingOutfit model).
 */
export function MascotMoment({ onSelect }: Props) {
  const { lastAdded, dismissLastAdded, resolved } = useCart();

  // Auto-dismiss: clear the cart's lastAdded after a delay. Visibility is derived
  // from lastAdded itself, so no mirrored state is needed.
  useEffect(() => {
    if (!lastAdded) return;
    const t = setTimeout(dismissLastAdded, 7000);
    return () => clearTimeout(t);
  }, [lastAdded, dismissLastAdded]);

  const visible = lastAdded !== null;

  const suggestions = useMemo(() => {
    if (!lastAdded) return [];
    const inBag = new Set(resolved.map((l) => l.garmentId));
    const pool = lastAdded.suggestions ?? lastAdded.garment.pairsWith.map(garmentById);
    return pool.filter((g): g is Garment => !!g && !inBag.has(g.id)).slice(0, 2);
  }, [lastAdded, resolved]);

  const line = useMemo(
    () => (lastAdded ? LINES[lastAdded.at % LINES.length] : LINES[0]),
    [lastAdded],
  );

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
            {/* Spider */}
            <motion.div
              initial={{ scale: 0.6, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 16, delay: 0.05 }}
              className="h-24 w-24 flex-shrink-0 drop-shadow-[0_8px_18px_rgba(0,0,0,0.6)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={suggestions.length ? "/images/mascot/spider-point.png" : "/images/mascot/spider-excited.png"}
                alt=""
                className="h-full w-full object-contain"
              />
            </motion.div>

            {/* Speech card */}
            <div className="relative flex-1 rounded-2xl border border-white/10 bg-guild-bone p-4 text-guild-black shadow-[0_18px_40px_rgba(0,0,0,0.5)]">
              <span className="absolute -left-2 bottom-6 h-4 w-4 rotate-45 bg-guild-bone" aria-hidden />
              <button
                onClick={hide}
                aria-label="Dismiss"
                className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-neutral-400 hover:bg-black/5 hover:text-black"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
              <p className="pr-6 text-sm font-semibold leading-snug">{line}</p>
              <p className="mt-0.5 text-xs text-neutral-500">
                {lastAdded.garment.name} · {lastAdded.size} added.
              </p>

              {suggestions.length > 0 && (
                <>
                  <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-guild-red">Pairs well with</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {suggestions.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => {
                          hide();
                          onSelect(g);
                        }}
                        className="group flex items-center gap-2 rounded-xl border border-neutral-200 bg-white p-1.5 text-left transition hover:border-guild-red"
                      >
                        <div className="h-12 w-10 flex-shrink-0 overflow-hidden rounded-md bg-neutral-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={g.angles.front} alt="" className="h-full w-full object-contain" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-semibold leading-tight">{g.name}</p>
                          <p className="text-[11px] tabular-nums text-neutral-500">{formatINR(g.price)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
