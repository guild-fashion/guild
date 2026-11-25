"use client";
/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/api";
import { LOOKS, type LookPiece } from "@/data/nike";
import "./runway.css";

interface Props {
  onAdd?: (piece: LookPiece, size: string) => void;
}

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const pad2 = (n: number) => (n < 10 ? "0" + n : "" + n);

/**
 * "Try the Look" — Nikey runway section, ring mode, ported.
 * N = n * ceil(8/n) bodies walk a 3D ring; a critically damped spring
 * (K=95, C=2√K) chases `target`; drag maps px→looks via `unit`.
 */
export function Runway({ onAdd }: Props) {
  const n = LOOKS.length;
  const N = n * Math.ceil(8 / n);
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [run, setRun] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [hot, setHot] = useState<number | null>(null);
  const [picking, setPicking] = useState<number | null>(null);
  const [pick, setPick] = useState<string>("");
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState("");
  const onAddRef = useRef(onAdd);
  useEffect(() => { onAddRef.current = onAdd; }, [onAdd]);
  const api = useRef<{ go: (i: number) => void; next: () => void; prev: () => void } | null>(null);

  useEffect(() => {
    const el = root.current; if (!el) return;
    const stage = el.querySelector<HTMLElement>("[data-rw-stage]")!;
    const actors = el.querySelector<HTMLElement>("[data-rw-actors]")!;
    const heroes = Array.from(el.querySelectorAll<HTMLElement>("[data-rw-hero]"));
    const cursor = el.querySelector<HTMLElement>("[data-rw-cursor]");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobMQ = matchMedia("(max-width: 749px)"); const mobile = () => mobMQ.matches;
    const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
    if (fine) el.classList.add("rw--cursor");

    // build the queue: originals + clones
    actors.querySelectorAll("[data-rw-clone]").forEach((c) => c.remove());
    const originals = Array.from(actors.querySelectorAll<HTMLElement>("[data-rw-model]"));
    for (let a = n; a < N; a++) { const c = originals[a % n].cloneNode(true) as HTMLElement; c.dataset.rwClone = "1"; c.querySelectorAll("img").forEach((im) => (im.loading = "lazy")); actors.appendChild(c); }
    const bodies = Array.from(actors.querySelectorAll<HTMLElement>("[data-rw-model]"));
    const sim = bodies.map((b, a) => ({ el: b, a, look: a % n }));

    const K = 95, C = 2 * Math.sqrt(K);
    let cur = -1.15, target = 0, vel = 0, still = false, raf = 0, last = 0, visible = false, dragging = false;
    let W = 0, H = 0, cx = 0, R = 0, P = 0, floor = 0, horizon = 0, unit = 120;
    const fs = 1.08;
    let idx = 0;

    const headerH = () => { const hd = document.querySelector("header"); return hd && !hd.contains(el) ? hd.getBoundingClientRect().height : 0; };
    let frozenVH = 0;
    function measure() {
      const m = mobile();
      const frameH = m ? (frozenVH || (frozenVH = innerHeight)) * 1.09 : Math.max(380, innerHeight - headerH());
      el!.style.setProperty("--rw-frame-h", Math.round(frameH) + "px");
      const r = stage.getBoundingClientRect(); W = r.width; H = r.height;
      const room = (H - 34 - 18) / fs; const modelH = Math.max(200, Math.round(room));
      el!.style.setProperty("--rw-model-h", modelH + "px");
      cx = W * 0.5; R = W * (m ? 0.72 : 0.62); P = W * (m ? 1.9 : 1.65);
      floor = H - 34; horizon = H * 0.36; unit = Math.max(m ? 90 : 120, W * 0.3);
      el!.style.setProperty("--rw-hx", cx + "px"); el!.style.setProperty("--rw-hy", "34px"); el!.style.setProperty("--rw-ax", (cx / W) * 100 + "%");
      render();
    }
    /** x = horizontal centre (px), bottom = px from the stage floor to the feet */
    function put(s: typeof sim[number], x: number, bottom: number, sc: number, o: number, blur: number, z: number) {
      const st = s.el.style;
      st.transform = `translateX(${x.toFixed(1)}px) translateX(-50%) scale(${sc.toFixed(4)})`;
      st.bottom = bottom.toFixed(1) + "px";
      st.opacity = o.toFixed(3); st.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : "none"; st.zIndex = "" + z;
      st.visibility = o < 0.01 ? "hidden" : "visible";
    }
    function placeRing(s: typeof sim[number]) {
      const step = TAU / N; let phi = ((s.a - cur) * step) % TAU; if (phi > Math.PI) phi -= TAU; if (phi < -Math.PI) phi += TAU;
      const z = R * (1 - Math.cos(phi)), sl = Math.abs(phi) / step;
      const p = (P / (P + z)) * (1 + (fs - 1) * clamp(1 - sl, 0, 1));
      const x = cx + R * Math.sin(phi) * (P / (P + z));
      const feet = horizon + (floor - horizon) * (P / (P + z));
      const blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
      let o = clamp((Math.cos(phi) + 0.55) / 0.3, 0, 1);
      if (still && sl < 0.02) o = 0;
      put(s, x, H - feet, p, o, blur, Math.round(p * 1000));
    }
    function render() { sim.forEach(placeRing); }
    function setStill(v: boolean) { if (still === v) return; still = v; el!.classList.toggle("rw--still", v); if (v) { heroes.forEach((h, i) => h.classList.toggle("is-on", i === idx)); render(); } }
    function stepFn(t: number) {
      const dt = last ? Math.min(0.034, (t - last) / 1000) : 1 / 60; last = t;
      if (reduce) { cur = target; vel = 0; } else { const sub = 3, h = dt / sub; for (let j = 0; j < sub; j++) { vel += (-K * (cur - target) - C * vel) * h; cur += vel * h; } }
      const busy = Math.abs(cur - target) > 0.0005 || Math.abs(vel) > 0.0005;
      if (!busy) { cur = target; vel = 0; }
      render();
      const moving = busy || dragging;
      if (moving) setStill(false);
      if (moving && visible && !document.hidden) raf = requestAnimationFrame(stepFn); else { raf = 0; if (!moving) setStill(true); }
    }
    const kick = () => { if (raf || !visible) return; last = 0; raf = requestAnimationFrame(stepFn); };
    const mod = (i: number) => ((i % n) + n) % n;
    function setIdx(i: number) { if (i === idx) return; idx = i; setIndex(i); heroes.forEach((h, k) => h.classList.toggle("is-on", k === i)); stage.classList.remove("is-sweep"); void stage.offsetWidth; stage.classList.add("is-sweep"); el!.style.setProperty("--rw-progress", ((i + 1) / n).toFixed(3)); }
    function moveTo(T: number) { target = T; setStill(false); setIdx(mod(Math.round(T))); kick(); restartAuto(); }
    function go(i: number) { let d = mod(i - idx); if (d > n / 2) d -= n; moveTo(Math.round(target) + d); }
    const next = () => moveTo(Math.round(target) + 1), prev = () => moveTo(Math.round(target) - 1);
    api.current = { go, next, prev };

    // autoplay
    let autoT: any = null, autoOn = true;
    function restartAuto() { if (autoT) clearTimeout(autoT); setRun(false); if (!autoOn || reduce) return; requestAnimationFrame(() => setRun(true)); autoT = setTimeout(() => { if (visible && !document.hidden && !dragging && !el!.classList.contains("rw--zoom")) next(); else restartAuto(); }, 5000); }
    el.addEventListener("rw:auto", ((e: CustomEvent) => { autoOn = e.detail; setPlaying(autoOn); if (autoOn) restartAuto(); else { if (autoT) clearTimeout(autoT); setRun(false); } }) as any);

    // drag
    let d: any = null;
    const onDown = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.button !== 0) return; d = { x: e.clientX, y: e.clientY, t: target, live: false, lx: e.clientX, lt: performance.now(), vx: 0, id: e.pointerId }; };
    const onMove = (e: PointerEvent) => {
      if (cursor && fine) { const r = stage.getBoundingClientRect(); cursor.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`; }
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.live) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 10) d = null; return; } d.live = true; dragging = true; el!.classList.add("is-dragging"); try { stage.setPointerCapture(e.pointerId); } catch {} }
      const now = performance.now(), dt = Math.max(1, now - d.lt); d.vx = d.vx * 0.6 + ((e.clientX - d.lx) / dt) * 0.4; d.lx = e.clientX; d.lt = now;
      target = d.t - dx / unit; setIdx(mod(Math.round(target))); kick();
    };
    const onUp = (e: PointerEvent) => {
      if (!d || e.pointerId !== d.id) return; const dd = d; d = null; if (!dd.live) return;
      dragging = false; el!.classList.remove("is-dragging");
      const fresh = performance.now() - dd.lt < 80; const vx = fresh ? dd.vx : 0;
      moveTo(Math.round(target + (-vx * 160) / unit));
      setTimeout(() => { /* swallow click */ }, 0);
    };
    stage.addEventListener("pointerdown", onDown); window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onUp);
    stage.addEventListener("pointerenter", () => cursor?.classList.add("is-on")); stage.addEventListener("pointerleave", () => cursor?.classList.remove("is-on"));
    stage.addEventListener("pointerover", (e) => { cursor?.classList.toggle("is-view", !!(e.target as Element).closest("[data-rw-zoom]")); });
    stage.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") prev(); });
    stage.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 4) return; e.preventDefault(); if (e.deltaX > 0) next(); else prev(); }, { passive: false });
    actors.addEventListener("click", (e) => { const hit = (e.target as Element).closest<HTMLElement>("[data-rw-go]"); if (hit && !dragging) go(parseInt(hit.dataset.rwGo!, 10)); });

    const io = new IntersectionObserver((en) => { visible = !!(en[0] && en[0].isIntersecting); if (visible) { if (!el!.classList.contains("is-revealed")) { el!.classList.add("is-revealed"); target = 0; moveTo(0); } kick(); } else { if (autoT) clearTimeout(autoT); } }, { threshold: 0.2 });
    io.observe(el);
    el.classList.add("rw--js");
    const ro = new ResizeObserver(() => measure()); ro.observe(stage);
    measure(); heroes[0]?.classList.add("is-on");
    document.addEventListener("visibilitychange", kick);

    return () => { io.disconnect(); ro.disconnect(); if (autoT) clearTimeout(autoT); if (raf) cancelAnimationFrame(raf); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp); document.removeEventListener("visibilitychange", kick); bodies.filter((b) => b.dataset.rwClone).forEach((b) => b.remove()); };
  }, [n, N]);

  const look = LOOKS[index];
  const total = look.pieces.reduce((s, p) => s + p.price, 0);
  const bundle = Math.round(total * 0.9);
  const key = (li: number, pi: number) => `${li}:${pi}`;
  const complete = look.pieces.every((_, pi) => added.has(key(index, pi)));

  const addPiece = useCallback((pi: number, size: string) => {
    const p = LOOKS[index].pieces[pi];
    onAddRef.current?.(p, size);
    setAdded((s) => new Set(s).add(key(index, pi)));
    setPicking(null); setPick(""); setMsg("");
  }, [index]);

  const addAll = () => {
    const missing = look.pieces.filter((_, pi) => !added.has(key(index, pi)));
    if (!missing.length) return;
    setMsg(`Pick a size for: ${missing.map((p) => p.name).join(", ")}`);
    const first = look.pieces.findIndex((_, pi) => !added.has(key(index, pi)));
    setPicking(first);
  };

  const toggleAuto = () => root.current?.dispatchEvent(new CustomEvent("rw:auto", { detail: !playing }));

  return (
    <section ref={root} id="try-the-look" className={`rw ${playing ? "is-playing" : ""} ${zoom ? "rw--zoom" : ""}`} aria-label="Try the look">
      <div className="rw__sticky">
        <div className="rw__grid">
          <div className="rw__left">
            <div className="rw__head">
              <div className="rw__intro">
                <p className="rw__eyebrow">Styled by Guild</p>
                <h2 className="rw__title">Try the Look.</h2>
                <p className="rw__sub">Six looks, styled head to toe. Tap the model to see every piece.</p>
              </div>
            </div>

            <div className="rw__stage" data-rw-stage tabIndex={0} role="region" aria-roledescription="carousel" aria-label="Try the Look — use arrow keys or swipe to change look">
              <span className="rw__floor" aria-hidden /><span className="rw__spot" aria-hidden />
              <div className="rw__actors" data-rw-actors>
                {LOOKS.map((lk, i) => (
                  <div key={i} className="rw__model" data-rw-model data-index={i}>
                    <span className="rw__shadow" aria-hidden />
                    <div className="rw__figure">
                      <div className="rw__art"><img src={lk.image} alt="" width={1100} height={1956} loading={i < 2 ? "eager" : "lazy"} draggable={false} /></div>
                      <button type="button" className="rw__hit" data-rw-go={i} aria-label={`Show look ${i + 1}: ${lk.name}`} tabIndex={-1} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="rw__heroes" data-rw-heroes>
                {LOOKS.map((lk, i) => (
                  <div key={i} className="rw__hero" data-rw-hero data-index={i}>
                    <span className="rw__shadow" aria-hidden />
                    <div className="rw__figure">
                      <div className="rw__art"><img src={lk.image} alt={lk.name} width={1100} height={1956} draggable={false} /></div>
                      <button type="button" className="rw__zoom" data-rw-zoom aria-label={`Zoom look ${i + 1}`} onClick={() => setZoom(true)} />
                    </div>
                  </div>
                ))}
              </div>
              <span className="rw__sweep" aria-hidden />
              <span className="rw__cursor" data-rw-cursor aria-hidden><span className="rw__cursor-in"><span className="rw__cursor-label rw__cursor-drag">Drag</span><span className="rw__cursor-label rw__cursor-view">View</span></span></span>
              <span className="rw__walk" aria-hidden><span className="rw__walk-line" /></span>
            </div>

            <div className="rw__controls">
              <button type="button" className="rw__icon" onClick={() => api.current?.prev()} aria-label="Previous look"><svg viewBox="0 0 26 14"><path d="M25 7H2M8 1L2 7l6 6" /></svg></button>
              <div className="rw__ticks">
                {LOOKS.map((lk, i) => (
                  <button key={i} type="button" className={`rw__tick ${i < index ? "is-past" : ""} ${i === index && run ? "is-run" : ""}`} aria-current={i === index ? "true" : undefined} onClick={() => api.current?.go(i)}>
                    <span className="rw__tick-bar" /><span className="rw__tick-label">{pad2(i + 1)}<span className="rw__tick-name">&nbsp;&nbsp;{lk.name}</span></span>
                  </button>
                ))}
              </div>
              <button type="button" className="rw__icon rw__auto" aria-pressed={playing} onClick={toggleAuto} aria-label={playing ? "Pause" : "Play"}>
                {playing ? <svg viewBox="0 0 14 14" fill="currentColor" stroke="none"><rect x="2" y="1" width="3.5" height="12" /><rect x="8.5" y="1" width="3.5" height="12" /></svg> : <svg viewBox="0 0 14 14" fill="currentColor" stroke="none"><path d="M3 1l9 6-9 6z" /></svg>}
              </button>
              <button type="button" className="rw__icon" onClick={() => api.current?.next()} aria-label="Next look"><svg viewBox="0 0 26 14"><path d="M1 7h23M18 1l6 6-6 6" /></svg></button>
            </div>

            {/* lightbox */}
            <div className="rw__lb" aria-hidden={!zoom}>
              <div className="rw__lb-stage" onClick={(e) => { if (e.target === e.currentTarget) setZoom(false); }}>
                <div className="rw__lb-model">
                  {zoom && <><img src={look.image} alt={look.name} draggable={false} />
                    <div className="rw__pins">
                      {look.pins.map(([x, y], pi) => (
                        <button key={pi} type="button" className={`rw__pin ${hot === pi ? "is-hot" : ""}`} data-tip={look.pieces[pi].name} style={{ left: `${x}%`, top: `${y}%`, ["--pi" as any]: pi + 1 }} onMouseEnter={() => setHot(pi)} onMouseLeave={() => setHot(null)} onClick={() => { setHot(pi); setPicking(pi); document.getElementById(`rw-item-${pi}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }}>
                          <span className="rw__pin-dot">{pi + 1}</span>
                        </button>
                      ))}
                    </div></>}
                </div>
              </div>
              <div className="rw__lb-top">
                <p className="rw__lb-cap"><span className="rw__lb-kicker">Look {pad2(index + 1)} / {pad2(n)}</span><span className="rw__lb-name">{look.name}</span></p>
                <button type="button" className="rw__lb-close" onClick={() => setZoom(false)} aria-label="Close"><svg viewBox="0 0 16 16"><path d="M2 2l12 12M14 2L2 14" /></svg></button>
              </div>
              <p className="rw__lb-hint">Tap a dot to shop the piece</p>
            </div>
          </div>

          <aside className="rw__panel">
            <div className="rw__panel-inner">
              <div className="rw__panel-head"><h3 className="rw__panel-title">In this look</h3><span className="rw__label">{look.pieces.length} pieces</span></div>
              <div className="rw__look-panel is-in" key={index}>
                <div className="rw__mhead"><span className="rw__mhead-title">{look.name}</span><span className="rw__label">{look.pieces.length} pieces</span></div>
                <ul className="rw__items">
                  {look.pieces.map((p, pi) => {
                    const isAdded = added.has(key(index, pi)), isPick = picking === pi;
                    return (
                      <li key={pi} id={`rw-item-${pi}`} className={`rw__item ${hot === pi ? "is-hot" : ""} ${isPick ? "is-picking" : ""} ${isAdded ? "is-added" : ""}`} style={{ ["--i" as any]: pi }} onMouseEnter={() => setHot(pi)} onMouseLeave={() => setHot(null)}>
                        {p.tag && <span className="rw__tag"><span className="rw__tag-text">{p.tag}</span></span>}
                        <a className="rw__media" href={p.url}><img src={p.image} alt="" loading="lazy" /><span className="rw__num">{pi + 1}</span></a>
                        <div className="rw__info"><span className="rw__type">{p.vendor}</span><a className="rw__name" href={p.url}>{p.name}</a><span className="rw__price"><span>{formatINR(p.price)}</span></span></div>
                        <button type="button" className="rw__add" aria-label={`Add ${p.name}`} onClick={() => { setPicking(isPick ? null : pi); setPick(""); setMsg(""); }}>
                          <svg className="rw__i-plus" viewBox="0 0 20 20"><path d="M10 3v14M3 10h14" /></svg>
                          <svg className="rw__i-check" viewBox="0 0 20 20"><path d="M4 10.5l4 4 8-9" /></svg>
                        </button>
                        {isPick && (
                          <div className="rw__picker">
                            <div><div className="rw__opt-name">Size</div><div className="rw__opt-values">{p.sizes.map((s) => <button key={s} type="button" className={`rw__pill-label ${pick === s ? "is-on" : ""}`} onClick={() => setPick(s)}>{s}</button>)}</div></div>
                            <button type="button" className="rw__confirm" disabled={!pick} onClick={() => addPiece(pi, pick)}>Add to bag</button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className={`rw__bundle ${complete ? "is-complete" : ""}`}>
                  <p className="rw__msg">{msg}</p>
                  <div className="rw__bundle-row">
                    <div className="rw__bundle-copy"><span className="rw__bundle-title">Complete the look</span><span className="rw__bundle-note">Bundle all {look.pieces.length} and save 10%</span></div>
                    <div className="rw__bundle-price"><s>{formatINR(total)}</s><strong>{formatINR(bundle)}</strong></div>
                  </div>
                  <button type="button" className="rw__cta" onClick={addAll}>
                    {complete ? <span>Full look in your bag</span> : <><span className="rw__cta-add">Add full look to bag</span><span className="rw__cta-m">Add full look — {formatINR(bundle)}</span></>}
                    <svg viewBox="0 0 16 10"><path d="M1 5h13M10 1l4 4-4 4" /></svg>
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
