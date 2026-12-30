"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { instagramHandle, site } from "@/lib/site";
import { createGoldDust, type GoldDust } from "./goldDust";
import { NumberForm } from "./NumberForm";
import { wakeServer } from "./ticketNumber";
import "./golden-ticket.css";

const TICKET = "/images/golden-ticket/ticket-gold.webp";
/** Stacked silhouettes that give the metal a visible edge while it spins. */
const EDGES = [-3, -1.5, 0, 1.5, 3];
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

type Phase = "idle" | "charging" | "open";

/**
 * The page behind the WhatsApp golden ticket link. Tap the black ticket, it
 * charges, spins and lands gold side up. Everyone on the list gets this same
 * link, so the copy says "you've got a ticket" and never "you won".
 */
export function GoldenTicket() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [blast, setBlast] = useState(0);
  const [ticketNumber, setTicketNumber] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ticketRef = useRef<HTMLButtonElement>(null);
  const dustRef = useRef<GoldDust | null>(null);
  const runRef = useRef(0);
  const lastPointer = useRef(-1e9);

  // Spin starts at 180 (black back showing) and ends on a full turn (gold).
  const spin = useMotionValue(180);
  const scale = useMotionValue(1);
  const shake = useMotionValue(0);
  const glow = useMotionValue(0.35);
  const drop = useMotionValue(1);
  const y = useTransform(drop, (v) => `${v * 15}dvh`);

  const tiltXTarget = useMotionValue(0);
  const tiltYTarget = useMotionValue(0);
  const tiltX = useSpring(tiltXTarget, { stiffness: 90, damping: 16 });
  const tiltY = useSpring(tiltYTarget, { stiffness: 90, damping: 16 });
  const rotateY = useTransform(() => spin.get() + tiltY.get());
  const shineX = useTransform(tiltY, [-18, 18], [115, -15]);
  const shine = useMotionTemplate`${shineX}% 50%`;

  useEffect(() => {
    if (reduced || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const dust = createGoldDust(canvas, () => {
      const c = canvas.getBoundingClientRect();
      const t = ticketRef.current?.getBoundingClientRect();
      return t
        ? { x: t.left - c.left + t.width / 2, y: t.top - c.top + t.height / 2 }
        : { x: c.width / 2, y: c.height / 2 };
    });
    dustRef.current = dust;
    return () => {
      dust.destroy();
      dustRef.current = null;
    };
  }, [reduced]);

  useEffect(wakeServer, []);

  // Abandon a running sequence if the page unmounts.
  useEffect(() => () => void runRef.current++, []);

  // Sway on its own until a finger or mouse takes over.
  useAnimationFrame((t) => {
    if (reduced || performance.now() - lastPointer.current < 1600) return;
    tiltYTarget.set(Math.sin(t / 1300) * 13);
    tiltXTarget.set(Math.cos(t / 1700) * 6);
  });

  const onPointerMove = (e: React.PointerEvent) => {
    if (reduced) return;
    lastPointer.current = performance.now();
    tiltYTarget.set((e.clientX / window.innerWidth - 0.5) * 36);
    tiltXTarget.set((0.5 - e.clientY / window.innerHeight) * 24);
  };

  const open = async () => {
    if (phase !== "idle") return;
    if (reduced) {
      spin.set(0);
      drop.set(0);
      glow.set(0.8);
      setPhase("open");
      return;
    }
    const run = ++runRef.current;
    setPhase("charging");
    dustRef.current?.setPull(true);
    navigator.vibrate?.([12, 90, 16, 70, 22, 50, 30]);
    animate(glow, 1.25, { duration: 1.05, ease: "easeIn" });
    animate(scale, 0.88, { duration: 1.05, ease: "easeIn" });
    await animate(shake, [0, -1, 1, -1.6, 1.6, -2.4, 2.4, -3.2, 3.2, -3.8, 3.8, 0], {
      duration: 1.05,
      ease: "linear",
    });
    if (run !== runRef.current) return;

    dustRef.current?.setPull(false);
    dustRef.current?.burst();
    navigator.vibrate?.(70);
    setBlast(run);
    setPhase("open");
    animate(glow, 0.8, { duration: 1.6 });
    animate(drop, 0, { duration: 1.5, ease: EASE_OUT });
    animate(scale, [0.88, 1.22, 1], { duration: 1.9, times: [0, 0.28, 1], ease: EASE_OUT });
    animate(spin, 1080, { duration: 2.1, ease: EASE_OUT });
  };

  const reset = () => {
    runRef.current++;
    spin.set(180);
    scale.set(1);
    shake.set(0);
    animate(drop, 1, { duration: reduced ? 0 : 0.7, ease: EASE_OUT });
    glow.set(0.35);
    setPhase("idle");
    ticketRef.current?.focus({ preventScroll: true });
  };

  const showNumber = (issued: number) => {
    setTicketNumber(issued);
    navigator.vibrate?.(40);
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const isOpen = phase === "open";

  return (
    <main className="gt" data-phase={phase} onPointerMove={onPointerMove}>
      <div className="gt-weave" aria-hidden />
      <canvas ref={canvasRef} className="gt-dust" aria-hidden />

      <div className="gt-stage">
        <motion.div className="gt-lift" style={{ y }}>
          <motion.div className="gt-glow" style={{ opacity: glow }} aria-hidden />
          <div className="gt-rays" aria-hidden />
          {blast > 0 && isOpen && (
            <div key={blast} className="gt-blast" aria-hidden>
              <i /><i /><b />
            </div>
          )}

          <button
            ref={ticketRef}
            type="button"
            className="gt-hit"
            onClick={open}
            aria-label={!isOpen ? "Open your ticket" : ticketNumber ? `Your Guild Golden Ticket, number ${ticketNumber}` : "Your Guild Golden Ticket"}
            aria-disabled={phase !== "idle"}
          >
            <motion.span
              className="gt-ticket"
              style={{ rotateX: tiltX, rotateY, rotateZ: shake, scale }}
            >
              {EDGES.map((z) => (
                <span key={z} className="gt-edge" style={{ transform: `translateZ(${z}px)` }} />
              ))}
              <span className="gt-front">
                <Image src={TICKET} alt="" width={1200} height={528} preload unoptimized draggable={false} />
                {ticketNumber && (
                  <span className="gt-plate">
                    <small>Ticket No.</small> {ticketNumber}
                  </span>
                )}
                <motion.span className="gt-shine" style={{ backgroundPosition: shine }} />
              </span>
              <span className="gt-back">
                <span className="gt-back-rim" />
                <span className="gt-back-plate" />
                <span className="gt-back-text">
                  <Image
                    src="/images/brand/logo-wordmark.png"
                    alt=""
                    width={320}
                    height={105}
                    preload
                    draggable={false}
                  />
                  <em>Tap to open</em>
                </span>
              </span>
            </motion.span>
          </button>
        </motion.div>
      </div>

      <section className="gt-copy" inert={!isOpen} aria-live="polite">
        <h1>
          <span className="gt-kicker">You&rsquo;ve got a</span>
          <span className="gt-title" aria-label="Golden Ticket">
            {["Golden", "Ticket"].map((word, wi) => (
              <span key={word} className="gt-word" aria-hidden>
                {[...word].map((ch, i) => (
                  <span key={i} style={{ "--i": wi * 6 + i } as React.CSSProperties}>
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </span>
        </h1>
        <div className="gt-claim">
          {ticketNumber ? (
            <p className="gt-number">
              Your ticket number is <strong>{ticketNumber}</strong>
              <span>Take a screenshot and keep it for the Live.</span>
            </p>
          ) : (
            <NumberForm onNumber={showNumber} />
          )}
        </div>
        <p className="gt-prize">
          One Golden Ticket customer gets a <strong>PS5 + GTA 6</strong>
        </p>
        <p className="gt-when">
          Winner chosen by the Guild team. Revealed live on Instagram, 31&nbsp;December.
        </p>
        <div className="gt-actions">
          <a href={site.instagram} target="_blank" rel="noopener noreferrer">
            Watch on {instagramHandle}
          </a>
          <button type="button" onClick={reset}>Open it again</button>
        </div>
        <p className="gt-small">
          For customers with a single bill of ₹1,500 or more at Guild, Kinnigoli, in
          Nov&ndash;Dec 2026. Nothing to buy, nothing to pay.
        </p>
      </section>
    </main>
  );
}
