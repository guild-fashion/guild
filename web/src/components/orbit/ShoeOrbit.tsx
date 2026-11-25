"use client";
/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef, useState } from "react";
import { formatINR } from "@/lib/api";
import { ORBIT_SHOES, type OrbitShoe } from "@/data/nike";
import "./shoe-orbit.css";

interface Props {
  onAdd?: (shoe: OrbitShoe, size: string) => void;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const pad2 = (n: number) => (n < 10 ? "0" + n : "" + n);

/**
 * Shoe Orbit — a ring of shoes on an arc; a knurled chrome roller spins it.
 * Geometry and spring constants are the Nikey defaults (data-cx 80, cy 117,
 * r 97, hero 121, step 21, fade 2.5; mobile 113/80/95/128/24/1.5).
 */
export function ShoeOrbit({ onAdd }: Props) {
  const secRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(1);
  const [swap, setSwap] = useState(false);
  const [chosen, setChosen] = useState<string>("");
  const [status, setStatus] = useState<string>("");
  const onAddRef = useRef(onAdd);
  useEffect(() => { onAddRef.current = onAdd; }, [onAdd]);

  useEffect(() => {
    const sec = secRef.current; if (!sec) return;
    const stage = sec.querySelector<HTMLElement>("[data-so-stage]")!;
    const shoes = Array.from(sec.querySelectorAll<HTMLElement>("[data-so-shoe]"));
    const n = shoes.length;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mq = matchMedia("(max-width: 749.98px)"); const mob = () => mq.matches;
    const LOOP = n > 2, TILT = 0.55, FLOAT = !reduce, SIGN = -1;
    const ring = sec.querySelector<HTMLElement>("[data-so-ring]"), ring2 = sec.querySelector<HTMLElement>("[data-so-ring2]");
    const wheel = sec.querySelector<HTMLElement>("[data-so-wheel]"), ridgeBox = sec.querySelector<HTMLElement>("[data-so-ridges]");

    let dead = false; const L: [any, string, any, any][] = []; const timers: any[] = [];
    const on = (t: any, ty: string, fn: any, o?: any) => { t.addEventListener(ty, fn, o ?? false); L.push([t, ty, fn, o ?? false]); };
    const later = (fn: () => void, ms: number) => { const id = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(id); return id; };

    let vhH = 0, vhW = 0;
    const headerH = () => { const hd = document.querySelector("header"); return hd && !hd.contains(sec) ? hd.getBoundingClientRect().height : 0; };
    function sizeSection() { const w = innerWidth; if (!vhH || !mob() || w !== vhW) { vhH = innerHeight; vhW = w; } sec!.style.setProperty("--so-sh", Math.round(vhH - headerH()) + "px"); }

    let W = 0, H = 0, G: { cx: number; cy: number; R: number; hero: number; step: number; fade: number } | null = null;
    function measure() {
      sizeSection(); W = sec!.clientWidth; H = sec!.clientHeight;
      G = mob()
        ? { cx: W * 1.13, cy: H * 0.80, R: W * 0.95, hero: 128, step: 24, fade: 1.5 }
        : { cx: W * 0.80, cy: H * 1.17, R: H * 0.97, hero: 121, step: 21, fade: 2.5 };
      if (ring) { ring.style.width = ring.style.height = G.R * 2 + "px"; ring.style.transform = `translate(${G.cx - G.R}px,${G.cy - G.R}px)`; }
      if (ring2) { const r2 = G.R - (shoes[0].offsetWidth || 300) * 0.32; ring2.style.width = ring2.style.height = r2 * 2 + "px"; ring2.style.transform = `translate(${G.cx - r2}px,${G.cy - r2}px)`; }
      kick();
    }

    const START = 1;
    let v = START, target = START, vel = 0, dragging = false, cur = -1;
    const SMOOTH = 0.70;
    let dragV = START, lastTs = 0, wheelMode = false;
    const DROP = !reduce && "IntersectionObserver" in window;
    if (DROP) v = START + 2.4;
    const wrapD = (d: number) => { if (!LOOP) return d; d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; };
    const idxOf = (x: number) => { const i = Math.round(x); return LOOP ? ((i % n) + n) % n : clamp(i, 0, n - 1); };

    const RN = 44; const ridges: HTMLElement[] = [];
    if (ridgeBox) { ridgeBox.innerHTML = ""; for (let k = 0; k < RN; k++) { const r = document.createElement("i"); ridgeBox.appendChild(r); ridges.push(r); } }
    function drawRidges() {
      if (!ridges.length || !ridgeBox) return;
      const bw = ridgeBox.clientWidth || 1, off = -SIGN * v * 0.9;
      for (let k = 0; k < RN; k++) {
        let phi = ((k / RN) * Math.PI * 2 + off) % (Math.PI * 2); if (phi < 0) phi += Math.PI * 2; if (phi > Math.PI) phi -= Math.PI * 2;
        const el = ridges[k];
        if (Math.abs(phi) >= Math.PI / 2) { el.style.opacity = "0"; continue; }
        const c = Math.cos(phi), w = Math.max(1, 5 * c), x = bw * (0.5 + 0.5 * Math.sin(phi)) - w / 2;
        el.style.transform = `translateX(${x.toFixed(1)}px) scaleX(${(w / 4).toFixed(3)})`; el.style.opacity = (0.25 + 0.75 * c).toFixed(3);
      }
    }

    let tNow = 0;
    function render() {
      if (!G) return;
      for (let i = 0; i < n; i++) {
        const el = shoes[i], d = wrapD(i - v), ad = Math.abs(d);
        const ang = G.hero - d * G.step, rad = (ang * Math.PI) / 180;
        const x = G.cx + G.R * Math.cos(rad), y = G.cy - G.R * Math.sin(rad);
        const rot = -(ang - G.hero) * TILT;
        const sc = Math.max(0.3, 1 - 0.36 * ad);
        const op = ad > G.fade + 1.1 ? 0 : clamp(1 - (ad - G.fade) * 0.9, 0, 1);
        const bob = FLOAT && ad < 0.5 ? Math.sin(tNow / 700) * 5 * (1 - ad * 2) : 0;
        el.style.transform = `translate3d(${x.toFixed(1)}px,${(y + bob).toFixed(1)}px,0) translate(-50%,-62%) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        el.style.opacity = op.toFixed(3); el.style.zIndex = "" + (100 - Math.round(ad * 10)); el.style.pointerEvents = op < 0.15 ? "none" : "";
      }
      drawRidges();
      const a = idxOf(v);
      if (a !== cur) { cur = a; shoes.forEach((s, k) => { s.tabIndex = k === a ? 0 : -1; }); if (wheel) { wheel.setAttribute("aria-valuenow", "" + (a + 1)); } setSwap(true); later(() => { if (!dead) { setActive(a); setSwap(false); } }, 140); }
    }

    let raf = 0, visible = true;
    function damp(goal: number, st: number, dt: number) { const omega = 2 / st, x = omega * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x); const ch = v - goal, tmp = (vel + omega * ch) * dt; vel = (vel - omega * tmp) * e; v = goal + (ch + tmp) * e; }
    function tick(ts: number) {
      raf = 0; if (dead) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 1 / 60; lastTs = ts; tNow = ts;
      const goal = dragging ? dragV : target;
      damp(goal, dragging ? (wheelMode ? 0.16 : 0.08) : SMOOTH, dt);
      const still = !dragging && Math.abs(goal - v) < 0.0004 && Math.abs(vel) < 0.0004;
      if (still) { v = goal; vel = 0; }
      render();
      if (!still || dragging || (FLOAT && visible && !document.hidden)) raf = requestAnimationFrame(tick); else lastTs = 0;
    }
    const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(tick); };
    function goTo(t: number) { if (!LOOP) t = clamp(t, 0, n - 1); target = t; kick(); }
    const step = (dir: number) => goTo(Math.round(target) + dir);
    function goToIndex(i: number) { if (!LOOP) { goTo(i); return; } goTo(Math.round(target + wrapD(i - target))); }

    let drag: any = null, moved = false;
    function startDrag(e: PointerEvent, src: HTMLElement, pps: number) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragV = v; drag = { src, x: e.clientX, y: e.clientY, v0: v, pps, lx: e.clientX, lt: performance.now(), vv: 0, id: e.pointerId, live: src === wheel }; moved = false;
      if (src === wheel) { e.preventDefault(); try { wheel!.setPointerCapture(e.pointerId); } catch {} dragging = true; kick(); }
    }
    function moveDrag(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.live) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 10) drag = null; return; } drag.live = true; dragging = true; drag.v0 = dragV = v; drag.x = e.clientX; stage.classList.add("so-dragging"); try { stage.setPointerCapture(e.pointerId); } catch {} }
      moved = true;
      const now = performance.now(), dt = Math.max(1, now - drag.lt);
      drag.vv = drag.vv * 0.6 + ((SIGN * (e.clientX - drag.lx)) / drag.pps / dt) * 0.4; drag.lx = e.clientX; drag.lt = now;
      let nv = drag.v0 + (SIGN * dx) / drag.pps;
      if (!LOOP) nv = nv < 0 ? nv * 0.35 : nv > n - 1 ? n - 1 + (nv - n + 1) * 0.35 : nv;
      dragV = nv; kick();
    }
    function endDrag(e?: PointerEvent) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const d = drag; drag = null; stage.classList.remove("so-dragging");
      if (!d.live) return; dragging = false;
      const fresh = performance.now() - d.lt < 80;
      goTo(Math.round(dragV + (fresh ? clamp(d.vv * 110, -2.5, 2.5) : 0)));
      if (moved) later(() => { moved = false; }, 0);
    }
    if (wheel) on(wheel, "pointerdown", (e: PointerEvent) => startDrag(e, wheel, mob() ? 46 : 64));
    on(stage, "pointerdown", (e: PointerEvent) => startDrag(e, stage, mob() ? 130 : 220));
    on(window, "pointermove", moveDrag); on(window, "pointerup", endDrag); on(window, "pointercancel", endDrag);
    on(stage, "dragstart", (e: Event) => e.preventDefault());
    shoes.forEach((el, i) => on(el, "click", (e: Event) => { if (moved) { e.preventDefault(); return; } goToIndex(i); }));

    let wTimer: any = null;
    function wheelMove(delta: number) {
      if (!wheelMode) { wheelMode = true; dragV = dragging ? dragV : v; }
      dragging = true; dragV += delta / 240; if (!LOOP) dragV = clamp(dragV, -0.3, n - 0.7); kick();
      if (wTimer) clearTimeout(wTimer);
      wTimer = later(() => { dragging = false; wheelMode = false; goTo(Math.round(dragV)); }, 160);
    }
    if (wheel) on(wheel, "wheel", (e: WheelEvent) => { e.preventDefault(); let d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (e.deltaMode === 1) d *= 32; wheelMove(d); }, { passive: false });
    on(stage, "wheel", (e: WheelEvent) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return; e.preventDefault(); wheelMove(-SIGN * e.deltaX); }, { passive: false });
    if (wheel) on(wheel, "keydown", (e: KeyboardEvent) => { const k = e.key; if (k === "ArrowRight" || k === "ArrowDown") { e.preventDefault(); step(1); } else if (k === "ArrowLeft" || k === "ArrowUp") { e.preventDefault(); step(-1); } else if (k === "Home") { e.preventDefault(); goToIndex(0); } else if (k === "End") { e.preventDefault(); goToIndex(n - 1); } });

    let io: IntersectionObserver | null = null, spun = !DROP;
    if ("IntersectionObserver" in window) { io = new IntersectionObserver((en) => { visible = !!(en[0] && en[0].isIntersecting); if (visible) { if (!spun && en[0].intersectionRatio > 0.25) { spun = true; goTo(START); } kick(); } }, { threshold: [0, 0.25] }); io.observe(sec); }
    if (!spun && !io) { spun = true; v = START; }
    let rq = 0; on(window, "resize", () => { if (!rq) rq = requestAnimationFrame(() => { rq = 0; measure(); }); });
    on(mq, "change", measure);
    sec.querySelectorAll<HTMLImageElement>(".so-img").forEach((im) => { if (!im.complete) on(im, "load", measure, { once: true }); });
    on(document, "visibilitychange", kick);
    measure(); render(); sec.classList.add("so-ready"); kick();

    return () => { dead = true; L.forEach(([t, ty, fn, o]) => t.removeEventListener(ty, fn, o)); timers.forEach(clearTimeout); if (wTimer) clearTimeout(wTimer); if (raf) cancelAnimationFrame(raf); io?.disconnect(); };
  }, []);

  const shoe = ORBIT_SHOES[active];
  const n = ORBIT_SHOES.length;

  function add(size: string) {
    setChosen(size);
    onAddRef.current?.(shoe, size);
    setStatus(`${shoe.name} · ${size} added to bag`);
    setTimeout(() => setStatus(""), 2600);
  }

  return (
    <section ref={secRef} id="shoe-orbit" className="so-sec" aria-label="Footwear">
      <div className="so-stage" data-so-stage>
        <div className="so-rings" data-so-rings aria-hidden>
          <div className="so-ring" data-so-ring />
          <div className="so-ring so-ring-in" data-so-ring2 />
        </div>
        {ORBIT_SHOES.map((s, i) => (
          <button key={i} type="button" className="so-shoe" data-so-shoe aria-label={s.name} tabIndex={-1}>
            
            <img src={s.image} alt={s.name} width={1200} height={1199} loading={i < 3 ? "eager" : "lazy"} className="so-img" draggable={false} />
          </button>
        ))}
      </div>

      <div className="so-ui">
        <div className={`so-info ${swap ? "so-swap" : ""}`} aria-live="polite">
          <div className="so-meta"><span>{pad2(active + 1)} / {pad2(n)}</span><span className="so-meta-line" aria-hidden /><span>Footwear · coming soon</span></div>
          <h2 className="so-name">{shoe.name}</h2>
          <div className="so-price-row"><span className="so-price">{formatINR(shoe.price)}</span></div>
          <a className="so-view" href={shoe.url}>View details<svg viewBox="0 0 16 10" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M1 5h13M10 1l4 4-4 4" /></svg></a>
        </div>

        <div className="so-bottom">
          <div className="so-wheel-wrap">
            <div className="so-wheel" data-so-wheel role="slider" tabIndex={0} aria-label="Drag the wheel" aria-valuemin={1} aria-valuemax={n} aria-valuenow={active + 1}>
              <div className="so-roller"><div className="so-ridges" data-so-ridges /><div className="so-roller-shade" /><div className="so-roller-gloss" /></div>
              <span className="so-notch" aria-hidden />
            </div>
            <div className="so-wheel-labels" aria-hidden><span>Drag</span><span>Spin the wheel</span><span>{pad2(n)}</span></div>
          </div>
          <div className="so-buy">
            <div className="so-buy-label">Select a size</div>
            <div className="so-sizes" role="group" aria-label="Size">
              {shoe.sizes.map((sz) => (
                <button key={sz} type="button" className={`so-size ${chosen === sz ? "so-on" : ""}`} onClick={() => add(sz)}>{sz}</button>
              ))}
            </div>
            <div className="so-status" role="status" aria-live="polite">
              {status && <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>{status}</>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
