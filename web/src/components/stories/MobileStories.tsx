"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/api";
import { STORIES, type LookPiece } from "@/data/nike";
import "./stories.css";

interface Props { onAdd?: (piece: LookPiece, size: string) => void }

/**
 * Instagram-style story circles. Mobile only (≤749px) — same as the reference.
 * Tap → fullscreen viewer: progress bars (5s/story), tap halves to navigate,
 * swipe down to close, bag button opens a product dock.
 */
export function MobileStories({ onAdd }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [dock, setDock] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ratio, setRatio] = useState(0);
  const [picking, setPicking] = useState<LookPiece | null>(null);
  const [pick, setPick] = useState("");
  const [toast, setToast] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const onAddRef = useRef(onAdd);
  useEffect(() => { onAddRef.current = onAdd; }, [onAdd]);
  // the rAF loop reads these without restarting
  const holdRef = useRef(false);
  useEffect(() => { holdRef.current = paused || dock || !!picking; }, [paused, dock, picking]);

  const close = useCallback(() => { setOpen(null); setDock(false); setPicking(null); setPaused(false); setRatio(0); dialog.current?.close(); document.body.style.overflow = ""; }, []);
  const go = useCallback((d: number) => { setOpen((o) => { if (o === null) return o; const nx = o + d; if (nx < 0) return 0; if (nx >= STORIES.length) { setTimeout(close, 0); return o; } return nx; }); setRatio(0); setDock(false); }, [close]);

  useEffect(() => {
    if (open === null) return;
    if (!matchMedia("(max-width: 749px)").matches) { const t = setTimeout(close, 0); return () => clearTimeout(t); }
    const dlg = dialog.current; if (dlg && !dlg.open) dlg.showModal();
    document.body.style.overflow = "hidden";
    const id = STORIES[open].id;
    const dur = STORIES[open].seconds * 1000;
    let acc = 0, raf = 0, lastT = 0;
    const tick = (t: number) => {
      if (!lastT) { lastT = t; setSeen((s) => (s.has(id) ? s : new Set(s).add(id))); }
      const dt = Math.min(100, t - lastT); lastT = t;
      if (!holdRef.current) acc += dt;
      const r = acc / dur; setRatio(Math.min(1, r));
      if (r >= 1) { go(1); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, go, close]);

  // gestures
  const g = useRef<{ x: number; y: number; t: number; hold?: ReturnType<typeof setTimeout> } | null>(null);
  const onDown = (e: React.PointerEvent) => { g.current = { x: e.clientX, y: e.clientY, t: performance.now() }; g.current.hold = setTimeout(() => setPaused(true), 200); };
  const onUp = (e: React.PointerEvent, side: "l" | "r") => {
    const s = g.current; g.current = null; if (!s) return; clearTimeout(s.hold);
    const held = paused; setPaused(false);
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)) { close(); return; }
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? 1 : -1); return; }
    if (held && performance.now() - s.t > 200) return;
    go(side === "l" ? -1 : 1);
  };

  const story = open !== null ? STORIES[open] : null;

  function add(p: LookPiece, size: string) {
    onAddRef.current?.(p, size); setPicking(null); setPick("");
    setToast("✓ Added to bag"); setTimeout(() => setToast(""), 2800);
    try { navigator.vibrate?.(12); } catch {}
  }

  return (
    <div className="st">
      <div className="st-row" role="list">
        {STORIES.map((s, i) => (
          <div key={s.id} className="st-item" role="listitem">
            <button type="button" className="st-circle" data-seen={seen.has(s.id) || undefined} onClick={() => setOpen(i)}>
              <span className="st-ring"><img src={s.image} alt="" loading="lazy" /></span>
              <span className="st-label">{s.label}</span>
            </button>
          </div>
        ))}
      </div>

      <dialog ref={dialog} className="st-viewer" onCancel={(e) => { e.preventDefault(); if (picking) setPicking(null); else if (dock) setDock(false); else close(); }}>
        {story && (
          <div className={`st-screen ${dock ? "has-dock" : ""}`}>
            <div className="st-media"><img key={story.id} src={story.image} alt="" /></div>
            <div className="st-shade" />
            <div className="st-progress">{STORIES.map((s, k) => <span key={s.id}><i style={{ transform: `scaleX(${k < open! ? 1 : k === open ? ratio : 0})` }} /></span>)}</div>
            <header className="st-header">
              <span className="st-name">Guild · {story.label}</span>
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"}>{paused ? <svg viewBox="0 0 24 24"><path d="M7 4l12 8-12 8z" /></svg> : <svg viewBox="0 0 24 24"><path d="M8 4v16M16 4v16" /></svg>}</button>
              <button type="button" onClick={close} aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            </header>
            <div className="st-nav">
              <button type="button" aria-label="Previous" onPointerDown={onDown} onPointerUp={(e) => onUp(e, "l")} />
              <button type="button" aria-label="Next" onPointerDown={onDown} onPointerUp={(e) => onUp(e, "r")} />
            </div>
            <div className="st-footer">
              <button type="button" className="st-shop" onClick={() => setDock((d) => !d)} aria-label="Shop this story">
                <svg viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0" /></svg>
                <span className="st-shop-count">{story.products.length}</span>
              </button>
              <span className="st-spacer" />
            </div>
            {dock && (
              <div className="st-dock">
                <div className={`st-dock-track ${story.products.length > 1 ? "is-multi" : ""}`}>
                  {story.products.map((p, k) => (
                    <div key={k} className="st-card">
                      <div className="st-card-media"><a className="st-card-img" href={p.url}><img src={p.image} alt="" /></a></div>
                      <div className="st-card-info"><span className="st-vendor">{p.vendor}</span><a className="st-card-title" href={p.url}>{p.name}</a><div className="st-price">{formatINR(p.price)}</div></div>
                      <button type="button" className="st-card-add" aria-label={`Add ${p.name}`} onClick={() => { setPicking(p); setPick(""); }}><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {picking && (
              <div className="st-panel">
                <div className="st-panel-head"><span>Choose a size</span><button type="button" onClick={() => setPicking(null)} aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
                <div className="st-pick"><span className="st-pick-img"><img src={picking.image} alt="" /></span><div><span className="st-vendor">{picking.vendor}</span><span className="st-pick-title">{picking.name}</span><div className="st-price">{formatINR(picking.price)}</div></div></div>
                <div className="st-options"><fieldset><legend>Size</legend>{picking.sizes.map((s) => <button key={s} type="button" aria-pressed={pick === s} onClick={() => setPick(s)}>{s}</button>)}</fieldset></div>
                <button type="button" className="st-confirm" disabled={!pick} onClick={() => add(picking, pick)}>Add to bag</button>
              </div>
            )}
            <p className="st-toast">{toast}</p>
          </div>
        )}
      </dialog>
    </div>
  );
}
