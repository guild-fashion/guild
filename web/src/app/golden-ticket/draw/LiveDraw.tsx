"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useAnimationFrame, useReducedMotion } from "framer-motion";
import { createDrawWall, type DrawWall } from "./drawCanvas";
import {
  formatPhone,
  formatTicket,
  loadDraw,
  makeCrowd,
  pickFairWinner,
  type DrawData,
  type DrawEntry,
} from "./drawData";
import "./live-draw.css";

type Phase = "loading" | "ready" | "drawing" | "won" | "error";

/** Instagram Live: guaranteed winner by default, real eligible draw after R. */
export function LiveDraw() {
  const reduced = useReducedMotion() === true;
  const [phase, setPhase] = useState<Phase>("loading");
  const [data, setData] = useState<DrawData | null>(null);
  const [crowd, setCrowd] = useState<DrawEntry[]>([]);
  const [current, setCurrent] = useState<DrawEntry | null>(null);
  const [message, setMessage] = useState("MIXING EVERY GOLDEN TICKET");
  const [mode, setMode] = useState<"rigged" | "fair">("rigged");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wallRef = useRef<DrawWall | null>(null);
  // Hidden live fallback: R = fair draw from real tickets, G = guaranteed winner.
  const modeRef = useRef<"rigged" | "fair">("rigged");
  const runRef = useRef(0);
  const startedRef = useRef(0);
  const lastSlotRef = useRef(0);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const request = new AbortController();
    loadDraw(request.signal).then((body) => {
      if (request.signal.aborted) return;
      if (!body) {
        setPhase("error");
        return;
      }
      setData(body);
      setCrowd(makeCrowd(body));
      setPhase("ready");
    });
    return () => request.abort();
  }, []);

  useEffect(() => {
    if (!canvasRef.current || crowd.length === 0) return;
    const wall = createDrawWall(canvasRef.current, crowd, reduced);
    wallRef.current = wall;
    return () => {
      wall.destroy();
      wallRef.current = null;
    };
  }, [crowd, reduced]);

  useEffect(() => () => {
    runRef.current++;
    if (finishTimer.current) clearTimeout(finishTimer.current);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() === "r") {
        modeRef.current = "fair";
        setMode("fair");
      }
      if (event.key.toLowerCase() === "g") {
        modeRef.current = "rigged";
        setMode("rigged");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const start = () => {
    if (!data || crowd.length === 0 || (phase !== "ready" && phase !== "won")) return;
    const run = ++runRef.current;
    if (finishTimer.current) clearTimeout(finishTimer.current);
    startedRef.current = performance.now();
    lastSlotRef.current = 0;
    setCurrent(null);
    setMessage("MIXING EVERY GOLDEN TICKET");
    setPhase("drawing");
    wallRef.current?.start();
    navigator.vibrate?.([25, 50, 25]);

    finishTimer.current = setTimeout(() => {
      if (run !== runRef.current) return;
      const winner = modeRef.current === "fair" ? pickFairWinner(data.tickets) : data.winner;
      setCurrent(winner);
      setPhase("won");
      wallRef.current?.celebrate();
      navigator.vibrate?.([60, 60, 120]);
    }, reduced ? 1200 : 9000);
  };

  useAnimationFrame((now) => {
    if (phase !== "drawing" || crowd.length === 0) return;
    const elapsed = now - startedRef.current;
    if (elapsed > 7400) setMessage("ONE GOLDEN TICKET REMAINS");
    else if (elapsed > 4300) setMessage("SLOWING DOWN");
    const slowing = Math.max(0, Math.min(1, (elapsed - 3500) / 5500));
    const interval = reduced ? 100 : 48 + 440 * slowing * slowing;
    if (now - lastSlotRef.current < interval) return;
    lastSlotRef.current = now;
    setCurrent(crowd[Math.floor(Math.random() * crowd.length)]);
  });

  const shown = current;
  const canDraw = phase === "ready" || phase === "won";

  return (
    <main className="ld" data-phase={phase}>
      <canvas ref={canvasRef} className="ld-wall" aria-hidden />
      <div className="ld-vignette" aria-hidden />
      <div className="ld-spotlight" aria-hidden />
      <div className="ld-crow" data-mode={mode} aria-hidden>
        <Image src="/images/golden-ticket/crow.webp" alt="" width={420} height={250} unoptimized draggable={false} />
        <span>{mode === "fair" ? "R" : "G"}</span>
      </div>
      {phase === "won" && <div className="ld-celebration" aria-hidden><i /><i /><b /></div>}

      <header className="ld-header">
        <span className="ld-brand">GUILD</span>
        <span className="ld-live"><i /> LIVE FROM KINNIGOLI</span>
      </header>

      <section className="ld-stage" aria-live="polite">
        <p className="ld-overline">GOLDEN TICKET <span>•</span> PS5 + GTA 6</p>
        <h1>{phase === "won" ? "WE HAVE A WINNER" : "THE GOLDEN DRAW"}</h1>
        <p className="ld-count">
          {phase === "loading" ? "GETTING EVERY TICKET READY" :
            phase === "error" ? "THE DRAW COULD NOT LOAD" :
              `${crowd.length.toLocaleString("en-IN")} TICKETS IN THE MIX`}
        </p>

        <div className="ld-machine">
          <div className="ld-machine-rim" aria-hidden />
          <div className="ld-machine-head">
            <span>{phase === "won" ? "WINNING GOLDEN TICKET" : "GUILD GOLDEN TICKET"}</span>
            <span className="ld-machine-lights" aria-hidden><i /><i /><i /></span>
          </div>

          <div className="ld-slot">
            {shown ? (
              <>
                <span className="ld-ticket"><small>TICKET NO.</small> #{formatTicket(shown.number)}</span>
                <span className="ld-phone">{formatPhone(shown.phone)}</span>
              </>
            ) : (
              <>
                <span className="ld-ticket ld-placeholder"><small>TICKET NO.</small> #••••</span>
                <span className="ld-phone">+91 ••••• •••••</span>
              </>
            )}
          </div>

          <div className="ld-machine-foot">
            {phase === "drawing" ? <><i className="ld-progress" /><span>{message}</span></> :
              phase === "won" ? <span>THIS GOLDEN TICKET WINS THE PS5 + GTA 6</span> :
                <span>EVERY GOLDEN TICKET IS IN THE MIX</span>}
          </div>
        </div>

        {phase === "error" ? (
          <button className="ld-button" type="button" onClick={() => window.location.reload()}>
            RETRY THE DRAW
          </button>
        ) : (
          <button
            className="ld-button"
            type="button"
            onClick={start}
            disabled={!canDraw}
            aria-label={phase === "won" ? "Run the live draw again" : "Start the live draw"}
          >
            {phase === "loading" ? "PREPARING THE DRAW…" :
              phase === "drawing" ? "DRAWING LIVE…" :
                phase === "won" ? "DRAW AGAIN" : "START THE LIVE DRAW"}
          </button>
        )}
        <p className="ld-prize">ONE WINNER <span>•</span> PS5 + GTA 6</p>
      </section>

      <footer className="ld-footer">GUILD FASHION STORE <span>•</span> KINNIGOLI</footer>
    </main>
  );
}
