"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { formatINR } from "@/lib/api";
import { orderChannel, orderChannelLabel, orderText, orderUrl } from "@/lib/order";
import { formatHours, primaryOutlet } from "@/lib/site";
import { useCart } from "./CartContext";

export function CartDrawer() {
  const { isOpen, close, resolved, setQty, remove, subtotal, mrpTotal, itemCount } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  const savings = mrpTotal - subtotal;
  const [copied, setCopied] = useState(false);
  const order = orderText(
    resolved.map((l) => ({ name: l.garment.name, size: l.size, qty: l.qty })),
    formatINR(subtotal),
  );
  // Instagram cannot be opened with a message written, so the order is copied to paste.
  const onOrder = () => {
    if (orderChannel !== "instagram") return;
    navigator.clipboard?.writeText(order).then(() => setCopied(true), () => {});
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.button
            aria-label="Close bag"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/55"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex h-full w-full max-w-[460px] flex-col border-l border-white/10 bg-guild-ink text-guild-bone shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <h2 className="display text-xl">Your bag</h2>
                <p className="text-xs text-guild-ash">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
              </div>
              <button
                onClick={close}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {resolved.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/ui/empty-bag.webp" alt="" className="h-40 w-40 object-contain" />
                  <p className="text-sm text-guild-ash">Nothing in here yet. The spider is waiting.</p>
                  <button onClick={close} className="text-xs uppercase tracking-widest text-guild-red-glow underline underline-offset-4">
                    Back to the rail
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-white/10">
                  {resolved.map((line) => (
                    <li key={line.lineId} className="flex gap-4 py-4">
                      <div className="h-24 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-white/5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={line.garment.image} alt="" className="h-full w-full object-contain p-1" />
                      </div>
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold leading-tight">{line.garment.name}</p>
                            <p className="mt-0.5 text-xs text-guild-ash">Size {line.size}</p>
                          </div>
                          <button
                            onClick={() => remove(line.lineId)}
                            aria-label={`Remove ${line.garment.name}`}
                            className="text-xs text-guild-ash transition hover:text-guild-red-glow"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-auto flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-white/15">
                            <button onClick={() => setQty(line.lineId, line.qty - 1)} aria-label="Decrease" className="h-8 w-8 text-lg leading-none hover:bg-white/10">−</button>
                            <span className="w-6 text-center text-sm tabular-nums">{line.qty}</span>
                            <button onClick={() => setQty(line.lineId, line.qty + 1)} aria-label="Increase" className="h-8 w-8 text-lg leading-none hover:bg-white/10">+</button>
                          </div>
                          <p className="text-sm font-semibold tabular-nums">{formatINR(line.garment.price * line.qty)}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {resolved.length > 0 && (
              <footer className="border-t border-white/10 px-6 py-5">
                <div className="space-y-1.5 text-sm">
                  {savings > 0 && (
                    <>
                      <div className="flex justify-between text-guild-ash">
                        <span>MRP</span>
                        <span className="tabular-nums line-through">{formatINR(mrpTotal)}</span>
                      </div>
                      <div className="flex justify-between text-guild-red-glow">
                        <span>You save</span>
                        <span className="tabular-nums">−{formatINR(savings)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-base font-semibold">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                </div>
                <a
                  href={orderUrl(order)}
                  target="_blank"
                  rel="noopener"
                  onClick={onOrder}
                  className="mt-4 block w-full rounded-xl bg-guild-red py-3.5 text-center text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-guild-red-deep"
                >
                  Order on {orderChannelLabel}
                </a>
                <p className="mt-3 text-center text-[11px] text-guild-ash" aria-live="polite">
                  {copied
                    ? "Order copied. Paste it in the chat."
                    : "You confirm size, address and payment with a person."}
                </p>
                <p className="mt-1 text-center text-[11px] text-guild-ash">
                  Or pick it up in {primaryOutlet.label} · open daily {formatHours()}
                </p>
              </footer>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
