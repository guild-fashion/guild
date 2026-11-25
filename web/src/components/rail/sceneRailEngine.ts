/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Scene Rail engine — imperative port of the Nikey "scene rail" script.
 *
 * React renders the markup once (see SceneRail.tsx); this attaches to the
 * section root and drives everything by hand: curved SVG rod, hover-turn with
 * width easing, damped-pendulum swing physics (brush, breeze, scroll, drop-in),
 * endless loop with clones, drag-glide, progress bar and the focus popup.
 *
 * Returns a destroy() for cleanup.
 */

export interface RailEngineOptions {
  hoverMs?: number;      // 650
  turnMs?: number;       // 850
  swing?: number;        // 0..100 → 75
  breeze?: boolean;      // true
  loop?: boolean;        // true
  shape?: "straight" | "tilted" | "curved" | "crossed";
  tilt?: number;         // deg, 3
  sag?: number;          // px, 30
  finish?: "chrome" | "brass" | "black" | "white" | "red";
  vhDesktop?: number;    // 90
  vhMobile?: number;     // 100
  onAdd?: (itemId: string, size: string) => void;
  onView?: (itemId: string) => void;
}

type Pos = 0 | 1 | -1;
interface View { el: HTMLElement; pos: Pos }
interface St {
  it: HTMLElement; g: HTMLElement; views: View[];
  p: number; t: number; asp: { pos: number; asp: number }[] | null; hpx: number;
  face: "front" | "back"; flip: boolean; orig: St; id: string;
}

function clamp(v: number, a: number, b: number) { return v < a ? a : v > b ? b : v; }
function pad2(n: number | string) { n = "" + n; return n.length < 2 ? "0" + n : n; }
function ss(x: number) { return x * x * (3 - 2 * x); }

export function createSceneRail(sec: HTMLElement, o: RailEngineOptions = {}) {
  const rackEl = sec.querySelector<HTMLElement>("[data-sr-rack]");
  if (!rackEl) return () => {};
  const rack: HTMLElement = rackEl;
  const items = Array.from(rack.querySelectorAll<HTMLElement>("[data-sr-item]"));
  if (!items.length) { sec.classList.remove("sr-pre"); return () => {}; }

  const HOVER_MS = o.hoverMs ?? 650;
  const TURN_MS = o.turnMs ?? 850;
  const SWING = clamp(o.swing ?? 75, 0, 100) / 100;
  const BREEZE = o.breeze !== false;
  const LOOP = o.loop !== false;
  const SHAPE = o.shape ?? "curved";
  const TILT = clamp(o.tilt ?? 3, 0, 20);
  const SAG = clamp(o.sag ?? 30, 0, 240);
  const VH_D = o.vhDesktop ?? 90, VH_M = o.vhMobile ?? 100;
  const FIN = ({
    chrome: ["#f6f7f8", "#b3b8be", "#5f656c"],
    brass: ["#f6e3b0", "#c79a45", "#7b5a1d"],
    black: ["#6a6a6a", "#2a2a2a", "#0d0d0d"],
    white: ["#ffffff", "#e7e5e2", "#b9b5b0"],
    red: ["#ff5a66", "#c1121f", "#5a060c"],
  } as Record<string, string[]>)[o.finish ?? "chrome"];

  const TOTAL = items.length;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fineHover = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const mobMQ = matchMedia("(max-width:749.98px)");
  const mobOn = () => mobMQ.matches;
  const canAnimate = !!Element.prototype.animate;

  let dead = false;
  const listeners: [any, string, any, any][] = [];
  const timers: ReturnType<typeof setTimeout>[] = [];
  const on = (t: any, type: string, fn: any, opt?: any) => { t.addEventListener(type, fn, opt ?? false); listeners.push([t, type, fn, opt ?? false]); };
  const later = (fn: () => void, ms: number) => { const id = setTimeout(() => { const k = timers.indexOf(id); if (k > -1) timers.splice(k, 1); if (!dead) fn(); }, ms); timers.push(id); return id; };

  /* ---- loop state ---- */
  let slOn = false, slClones: HTMLElement[] = [], slSetW = 0, slNormTimer: any = null;
  let quietUntil = 0;
  const quiet = () => { quietUntil = performance.now() + HOVER_MS + 140; };
  let cloneStates: St[] = [], tapSel: St | null = null, tapBack: St | null = null, lastPtr = "";
  let visible = true;

  items.forEach((it, i) => it.setAttribute("data-idx", "" + (i + 1)));
  const rackPad = () => parseFloat(getComputedStyle(rack).paddingLeft) || 0;
  const rackGap = () => { const cs = getComputedStyle(rack); return parseFloat(cs.columnGap) || parseFloat(cs.gap) || 0; };

  /* ---- peek ---- */
  const peekEl = sec.querySelector<HTMLElement>("[data-sr-peek]");
  const pName = sec.querySelector<HTMLElement>("[data-sr-pname]");
  const pPrice = sec.querySelector<HTMLElement>("[data-sr-pprice]");
  let peekCur: HTMLElement | null | undefined, peekTimer: any = null;
  function setPeek(it: HTMLElement | null) {
    if (!peekEl || peekCur === it) return;
    const had = !!peekCur; peekCur = it;
    if (peekTimer) { clearTimeout(peekTimer); peekTimer = null; }
    const show = () => {
      peekTimer = null; if (dead) return;
      if (it) { if (pName) pName.textContent = it.dataset.name || ""; if (pPrice) pPrice.textContent = it.dataset.price || ""; }
      peekEl.classList.toggle("sr-peek-on", !!it);
      peekEl.classList.remove("sr-peek-swap");
    };
    if (had && it) { peekEl.classList.add("sr-peek-swap"); peekTimer = setTimeout(show, 120); }
    else if (!it) peekTimer = setTimeout(show, 90);
    else show();
  }

  /* ---- views / widths ---- */
  const viewsOf = (root: HTMLElement): View[] =>
    Array.from(root.querySelectorAll<HTMLElement>(".sr-view")).map((el) => ({ el, pos: parseFloat(el.dataset.srPos!) as Pos })).sort((a, b) => a.pos - b.pos);
  function blend(views: View[], v: number) {
    for (let i = 0; i < views.length; i++) {
      let w = 0; const p = views[i].pos;
      const prev = i > 0 ? views[i - 1].pos : null, next = i < views.length - 1 ? views[i + 1].pos : null;
      if (v === p) w = 1;
      else if (v < p && prev !== null && v > prev) w = (v - prev) / (p - prev);
      else if (v > p && next !== null && v < next) w = (next - v) / (next - p);
      else if (v <= p && prev === null) w = 1;
      else if (v >= p && next === null) w = 1;
      views[i].el.style.opacity = "" + clamp(w, 0, 1);
    }
  }
  const states: St[] = items.map((it) => {
    const g = it.querySelector<HTMLElement>(".sr-garment")!;
    const s: St = { it, g, views: viewsOf(g), p: 0, t: 0, asp: null, hpx: 0, face: it.dataset.face === "back" ? "back" : "front", flip: true, orig: null as any, id: it.dataset.id || "" };
    s.orig = s; (it as any)._srSt = s; return s;
  });
  states.forEach((s) => blend(s.views, 0));
  const turnStates = () => (cloneStates.length ? states.concat(cloneStates) : states);

  function aspectOf(view: View) {
    const img = view.el.querySelector("img"); if (!img) return null;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) return img.naturalWidth / img.naturalHeight;
    const aw = +img.getAttribute("width")!, ah = +img.getAttribute("height")!;
    return aw > 0 && ah > 0 ? aw / ah : null;
  }
  const facePos = (s: St) => (s.face === "back" ? -1 : 1);
  function refreshAspects() {
    states.forEach((s) => {
      const fp = facePos(s); const pts: { pos: number; asp: number }[] = [];
      s.views.forEach((v) => { if (v.pos === 0 || v.pos === fp) { const a = aspectOf(v); if (a) pts.push({ pos: v.pos === fp ? 1 : v.pos, asp: a }); } });
      pts.sort((a, b) => a.pos - b.pos); s.asp = pts.length ? pts : null; s.flip = true;
    });
  }
  function aspectAt(s: St, e: number) {
    const pts = s.asp; if (!pts || !pts.length) return 0.33 + 0.65 * e;
    if (e <= pts[0].pos) return pts[0].asp;
    for (let i = 0; i < pts.length - 1; i++) if (e <= pts[i + 1].pos) { const f = (e - pts[i].pos) / (pts[i + 1].pos - pts[i].pos || 1); return pts[i].asp + (pts[i + 1].asp - pts[i].asp) * f; }
    return pts[pts.length - 1].asp;
  }
  const restW = (s: St) => (s.hpx ? Math.round(s.hpx * aspectAt(s, 0)) : parseFloat(s.it.style.width) || s.it.offsetWidth);
  const measureHeights = () => states.forEach((s) => { s.hpx = s.g.getBoundingClientRect().height || 0; });
  const applyWidth = (s: St, e: number) => { if (s.hpx) s.it.style.width = Math.round(s.hpx * aspectAt(s, e)) + "px"; };

  const stageEl = sec.querySelector<HTMLElement>(".sr-stage")!;
  const topEl = sec.querySelector<HTMLElement>(".sr-top"), footEl = sec.querySelector<HTMLElement>(".sr-foot");
  let fitCap = 0, fitVH = 0, fitW = 0, wasMob: boolean | null = null;
  function headerH() { const hd = document.querySelector("header"); return hd && !hd.contains(sec) ? Math.round(hd.getBoundingClientRect().height) : 0; }
  const outerH = (el: HTMLElement | null) => { if (!el) return 0; const cs = getComputedStyle(el); return el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0); };
  function fitHeight() {
    const vh = mobOn() ? VH_M : VH_D; if (!vh) { sec.style.removeProperty("--sr-sh"); return; }
    const exact = mobOn(), vw = innerWidth;
    if (!fitVH || !mobOn() || vw !== fitW) { fitVH = innerHeight; fitW = vw; }
    const avail = Math.max(320, (fitVH - headerH()) * vh / 100);
    sec.style.setProperty("--sr-sh", Math.round(avail) + "px");
    const cs = getComputedStyle(sec); const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    for (let k = 0; k < 4 && !exact; k++) {
      const cur = parseFloat(getComputedStyle(rack).getPropertyValue("--sr-h")) || 260;
      const used = pad + outerH(topEl) + stageEl.offsetHeight + outerH(footEl) + 8;
      const nh = clamp(cur + (avail - used), 220, fitCap || cur);
      if (Math.abs(nh - cur) < 2) break;
      rack.style.setProperty("--sr-h", nh.toFixed(1) + "px");
    }
  }
  function mobSync() {
    const m = mobOn(); sec.classList.toggle("sr-mob", m);
    if (wasMob === m) return; wasMob = m;
    if (curHover) { curHover.t = 0; curHover = null; setPeek(null); }
    if (tapSel) { tapSel.t = 0; tapSel = null; setPeek(null); }
    kick();
  }
  function autoFitHeight() {
    rack.style.removeProperty("--sr-h");
    if (mobOn()) { fitCap = parseFloat(getComputedStyle(sec).getPropertyValue("--sr-h-slide")) || 300; }
    else fitCap = parseFloat(getComputedStyle(rack).getPropertyValue("--sr-h")) || 300;
    rack.style.setProperty("--sr-h", fitCap.toFixed(1) + "px");
  }

  /* ---- rail shape ---- */
  const rodSvg = sec.querySelector<SVGSVGElement>("[data-sr-rodsvg]");
  const ROD_Y = 17; let railHTML = "";
  function railFns(x0: number, x1: number): ((x: number) => number)[] {
    const cx = (x0 + x1) / 2, hw = Math.max(1, (x1 - x0) / 2), t = Math.tan(TILT * Math.PI / 180);
    if (SHAPE === "tilted") return [(x) => (x - cx) * t];
    if (SHAPE === "curved") return [(x) => { const u = clamp((x - cx) / hw, -1, 1); return SAG * (1 - u * u); }];
    if (SHAPE === "crossed") return [(x) => (x - cx) * t, (x) => -(x - cx) * t];
    return [() => 0];
  }
  let railList: HTMLElement[] | null = null;
  function railItemsInOrder(): HTMLElement[] {
    if (!slOn) return items;
    if (!railList) railList = Array.from(rack.children).filter((n) => n.classList.contains("sr-item")) as HTMLElement[];
    return railList;
  }
  const inRackView = (el: HTMLElement, m = 0) => { const sl = rack.scrollLeft, l = el.offsetLeft; return l + el.offsetWidth > sl - m && l < sl + rack.clientWidth + m; };
  const visibleRailItems = (m = 0) => railItemsInOrder().filter((el) => inRackView(el, m));
  let straightDone = false;
  function layoutRail() {
    if (dead) return;
    sec.classList.add("sr-shaped");
    const sr = stageEl.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || innerWidth;
    const x0 = -sr.left - 30, x1 = vw - sr.left + 30;
    const fns = railFns(x0, x1);
    const rows: [number, number][][] = []; let mn = Infinity, mx = -Infinity;
    fns.forEach((f) => { const row: [number, number][] = []; for (let k = 0; k <= 32; k++) { const x = x0 + (x1 - x0) * k / 32, y = f(x); row.push([x, y]); if (y < mn) mn = y; if (y > mx) mx = y; } rows.push(row); });
    if (SHAPE === "straight") { if (!straightDone) { railItemsInOrder().forEach((it) => { it.style.translate = ""; }); straightDone = true; } }
    else {
      straightDone = false;
      const base = rack.offsetLeft - rack.scrollLeft;
      railItemsInOrder().forEach((it, i) => {
        const c = base + it.offsetLeft + it.offsetWidth / 2;
        if (c < x0 - 240 || c > x1 + 240) return;
        const y = fns[fns.length > 1 ? i % 2 : 0](clamp(c, x0, x1)) - mn;
        const t = "0 " + y.toFixed(1) + "px";
        if (it.style.translate !== t) it.style.translate = t;
      });
    }
    const pb = Math.ceil(mx - mn) + "px"; if (rack.style.paddingBottom !== pb) rack.style.paddingBottom = pb;
    if (!rodSvg) return;
    const W = Math.round(sr.width), H = Math.round(sr.height);
    const key = `${W}x${H}|${Math.round(x0)}|${Math.round(x1)}|${SHAPE}`;
    if (key === railHTML) return; railHTML = key;
    const gid = "srg-" + (sec.id || "rail");
    let html = `<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${FIN[0]}"/><stop offset=".5" stop-color="${FIN[1]}"/><stop offset="1" stop-color="${FIN[2]}"/></linearGradient></defs>`;
    rows.forEach((row) => {
      const d = "M" + row.map((pt, k) => pt[0].toFixed(1) + " " + (ROD_Y + pt[1] - mn + (k === 16 ? 0.3 : 0)).toFixed(1)).join(" L");
      html += `<path d="${d}" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="9" transform="translate(0 4)"/>`;
      html += `<path d="${d}" fill="none" stroke="url(#${gid})" stroke-width="7"/>`;
    });
    rodSvg.setAttribute("width", "" + W); rodSvg.setAttribute("height", "" + H); rodSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    rodSvg.innerHTML = html;
  }
  let layRaf = 0, layUntil = 0;
  function layTick() { layoutRail(); updateProg(); if (performance.now() < layUntil && !dead) layRaf = requestAnimationFrame(layTick); else layRaf = 0; }
  function kickLayout(ms?: number) { layUntil = Math.max(layUntil, performance.now() + (ms ?? HOVER_MS + 160)); if (!layRaf) layRaf = requestAnimationFrame(layTick); }

  function initWidths() {
    if (dead) return;
    mobSync(); refreshAspects(); fitCap = 0; autoFitHeight(); fitHeight(); measureHeights();
    states.forEach((s) => applyWidth(s, s.t));
    loopCheck(); if (slOn) slSyncWidths();
    layoutRail(); kickLayout(HOVER_MS + 220); updateProg();
    if (!curHover && !tapSel) setPeek(null);
  }
  let widthsQueued = false;
  const queueWidths = () => { if (widthsQueued) return; widthsQueued = true; requestAnimationFrame(() => { widthsQueued = false; initWidths(); }); };

  /* ---- swing physics ---- */
  const swingOn = SWING > 0 && !reduceMotion;
  const K_SPRING = 26, K_DAMP = 2.3, MAX_A = 11;
  let swingRaf = 0, swingLast = 0; const swinging = new Set<HTMLElement>();
  function impulse(el: Element | null, v: number) {
    if (!swingOn || !el || dead || document.hidden || !visible) return;
    const h = el as HTMLElement & { _srSw?: { a: number; v: number } };
    if (h.parentNode !== rack || !inRackView(h, 40)) return;
    const s = h._srSw || (h._srSw = { a: 0, v: 0 });
    s.v += v * SWING; swinging.add(h);
    if (!swingRaf) { swingLast = 0; swingRaf = requestAnimationFrame(swingLoop); }
  }
  function swingLoop(ts: number) {
    if (dead) return;
    const dt = swingLast ? Math.min(0.05, (ts - swingLast) / 1000) : 1 / 60; swingLast = ts;
    swinging.forEach((el) => {
      const s = (el as any)._srSw as { a: number; v: number };
      if (!s || !el.isConnected) { swinging.delete(el); return; }
      if (Math.abs(s.a) < 0.03 && Math.abs(s.v) < 0.08) { s.a = 0; s.v = 0; el.style.setProperty("--sr-sw", "0deg"); swinging.delete(el); return; }
      const h = dt / 2;
      for (let i = 0; i < 2; i++) { s.v += (-K_SPRING * s.a - K_DAMP * s.v) * h; s.a += s.v * h; }
      if (s.a > MAX_A) { s.a = MAX_A; s.v *= -0.35; } else if (s.a < -MAX_A) { s.a = -MAX_A; s.v *= -0.35; }
      el.style.setProperty("--sr-sw", (-s.a).toFixed(2) + "deg");
    });
    swingRaf = swinging.size ? requestAnimationFrame(swingLoop) : 0;
  }
  let scY = pageYOffset || 0, scT = 0;
  on(window, "scroll", () => {
    if (!swingOn || !visible) return;
    const now = performance.now(); if (now - scT < 110) return;
    const y = pageYOffset || 0, dt = now - scT, dy = y - scY; scY = y; scT = now;
    if (dt > 400 || !dy) return;
    const sp = dy / dt;
    visibleRailItems(0).forEach((el, i) => impulse(el, clamp(sp * 9, -16, 16) * (i % 2 ? 1 : -0.8) * (0.8 + (i % 3) * 0.15)));
  }, { passive: true });

  /* ---- hover turn ---- */
  let running = false, lastTs = 0, rafId = 0;
  function loop(ts: number) {
    if (dead) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(64, ts - lastTs); lastTs = ts;
    const k = 1 - Math.exp(-dt / (HOVER_MS * 0.3)); let busy = false;
    turnStates().forEach((s) => {
      const d = s.t - s.p;
      if (Math.abs(d) > 0.02) { s.p += d * k; busy = true; } else if (s.p !== s.t) { s.p = s.t; busy = true; } else return;
      const e = ss(s.p);
      s.it.style.setProperty("--sr-p", e.toFixed(4));
      s.it.classList.toggle("sr-live", e > 0.02);
      const sideOp = clamp((0.56 - e) / 0.12, 0, 1), frontOp = clamp((e - 0.44) / 0.12, 0, 1), fp = facePos(s);
      s.views.forEach((v) => {
        v.el.style.opacity = "" + (v.pos === 0 ? sideOp : v.pos === fp ? frontOp : 0);
        if (v.pos === 0) v.el.style.transform = e <= 0 ? "none" : `perspective(900px) rotateY(${(Math.min(1, e * 2) * -84).toFixed(2)}deg)`;
        else if (v.pos === fp) v.el.style.transform = e >= 1 ? "none" : `scale(${(0.92 + 0.08 * e).toFixed(4)})`;
      });
    });
    if (busy) rafId = requestAnimationFrame(loop); else { running = false; lastTs = 0; rafId = 0; }
  }
  const kick = () => { if (!running) { running = true; rafId = requestAnimationFrame(loop); } };

  let curHover: St | null = null;
  function setHover(s: St | null) {
    if (mobOn() || curHover === s) return;
    const prev = curHover;
    if (prev) { prev.t = 0; applyWidth(prev, 0); kickLayout(); }
    curHover = s; quiet();
    if (s) { s.t = 1; applyWidth(s, 1); kickLayout(); setPeek(s.it); impulse(s.it.previousElementSibling, -26); impulse(s.it.nextElementSibling, 26); }
    else setPeek(null);
    if (prev && prev !== s) { const pa = prev.it.previousElementSibling, pb = prev.it.nextElementSibling; if (pa && (!s || pa !== s.it)) impulse(pa, 12); if (pb && (!s || pb !== s.it)) impulse(pb, -12); }
    kick();
  }
  let drag: any = null, dragMoved = false;
  if (fineHover) {
    let mX = 0, mT = 0;
    on(rack, "mousemove", (ev: MouseEvent) => {
      if (drag && dragMoved) return;
      const now = performance.now(), rr = rack.getBoundingClientRect();
      const x = ev.clientX - rr.left - rack.clientLeft + rack.scrollLeft, y = ev.clientY;
      const inBand = y >= rr.top - 10 && y <= rr.bottom + 40, vis = visibleRailItems(0);
      if (mT && now - mT < 100 && swingOn && inBand) {
        const vx = (x - mX) / Math.max(1, now - mT);
        vis.forEach((el) => { if (curHover && el === curHover.it) return; const c = el.offsetLeft + el.offsetWidth / 2; if ((mX - c) * (x - c) < 0) impulse(el, clamp(vx * 24, -50, 50)); });
      }
      mX = x; mT = now;
      if (!inBand) { setHover(null); return; }
      if (curHover) { const cl = curHover.it.offsetLeft; if (x >= cl - 20 && x <= cl + curHover.it.offsetWidth + 20) return; }
      let best: St | null = null, bd = 1e9;
      vis.forEach((el) => { const l = el.offsetLeft, w = el.offsetWidth; if (x < l - 2 || x > l + w + 2) return; const d = Math.abs(x - (l + w / 2)); if (d < bd && (el as any)._srSt) { bd = d; best = (el as any)._srSt; } });
      setHover(best);
    });
    on(rack, "mouseleave", () => { mT = 0; setHover(null); });
  }

  /* ---- touch two-tap ---- */
  const touchTap = () => (lastPtr ? lastPtr !== "mouse" : !fineHover);
  on(rack, "pointerdown", (ev: PointerEvent) => { lastPtr = ev.pointerType || ""; }, true);
  function setTapped(s: St | null) {
    if (tapSel === s) return;
    const prev = tapSel;
    if (prev) { prev.t = 0; applyWidth(prev, 0); kickLayout(); }
    tapSel = s; quiet();
    if (s) { s.t = 1; applyWidth(s, 1); kickLayout(); setPeek(s.it); impulse(s.it.previousElementSibling, -26); impulse(s.it.nextElementSibling, 26); }
    else setPeek(null);
    kick();
  }
  function releaseTapBack() { const b = tapBack; tapBack = null; if (!b || dead || tapSel === b) return; b.t = 0; applyWidth(b, 0); quiet(); kickLayout(); setPeek(null); kick(); }
  function itemTap(e: Event, s: St) {
    e.preventDefault();
    if (touchTap() && tapSel !== s) { setTapped(s); centreOn(s.it); return; }
    if (tapSel && tapSel !== s) setTapped(null);
    if (tapSel === s) { tapBack = s; tapSel = null; }
    openFocus(s.orig || s, s.it);
  }
  let ctrRaf = 0;
  function centreOn(el: HTMLElement) {
    if (ctrRaf) cancelAnimationFrame(ctrRaf);
    const t0 = performance.now(), settle = HOVER_MS + 260, hardStop = settle + 700;
    const step = () => {
      ctrRaf = 0; if (dead) return;
      const max = rack.scrollWidth - rack.clientWidth;
      const target = clamp(el.offsetLeft + el.offsetWidth / 2 - rack.clientWidth / 2, 0, Math.max(0, max));
      const d = target - rack.scrollLeft, age = performance.now() - t0;
      if (reduceMotion || Math.abs(d) < 1.5) rack.scrollLeft = target; else rack.scrollLeft += d * 0.2;
      if ((age < settle || Math.abs(d) >= 1.5) && age < hardStop) ctrRaf = requestAnimationFrame(step);
    };
    ctrRaf = requestAnimationFrame(step);
  }
  on(rack, "touchstart", () => { if (ctrRaf) { cancelAnimationFrame(ctrRaf); ctrRaf = 0; } }, { passive: true });
  on(document, "pointerdown", (e: PointerEvent) => { if (!tapSel) return; const it = (e.target as Element)?.closest?.(".sr-item"); if (!it || !rack.contains(it)) setTapped(null); }, true);
  states.forEach((s) => {
    on(s.it, "click", (e: Event) => itemTap(e, s));
    on(s.it, "keydown", (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFocus(s, s.it); } });
    on(s.it, "focus", () => { if (!touchTap()) setHover(s); });
    on(s.it, "blur", () => { if (curHover === s) setHover(null); });
  });

  /* ---- drop-in ---- */
  let dropped = reduceMotion || !canAnimate || !("IntersectionObserver" in window);
  if (dropped) sec.classList.remove("sr-pre");
  let dropWaiting = false;
  function railReady(maxMs: number, cb: () => void) {
    const vw = innerWidth; let pending = 0, fired = false;
    const go = () => { if (!fired) { fired = true; cb(); } };
    items.forEach((it) => {
      const r = it.getBoundingClientRect(); if (r.right < 0 || r.left > vw) return;
      const im = it.querySelector<HTMLImageElement>('.sr-view[data-sr-pos="0"] img');
      if (!im || (im.complete && im.naturalWidth)) return;
      pending++; const done = () => { if (--pending <= 0) go(); };
      im.addEventListener("load", done, { once: true }); im.addEventListener("error", done, { once: true });
    });
    if (!pending) go(); else later(go, maxMs);
  }
  function dropIn() {
    if (dropped) return; dropped = true;
    const vw = innerWidth; let n = 0;
    railItemsInOrder().forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.right < 0 || r.left > vw) return;
      const delay = 120 + n * 85, dir = n % 2 ? -1 : 1; n++;
      el.animate([
        { transform: `translateY(-90px) rotate(${dir * 7}deg)`, opacity: 0 },
        { transform: `translateY(9px) rotate(${-dir * 2}deg)`, opacity: 1, offset: 0.7 },
        { transform: "translateY(0) rotate(0deg)", opacity: 1 },
      ], { duration: 640, delay, easing: "cubic-bezier(.25,.8,.35,1)", fill: "backwards" });
      later(() => impulse(el, dir * 34), delay + 560);
    });
    sec.classList.remove("sr-pre");
  }

  /* ---- focus view ---- */
  // The popup lives on <body> so position:fixed is never trapped by a transformed
  // ancestor. On destroy it goes back into the section (React may re-run the effect).
  const focus = sec.querySelector<HTMLElement>("[data-sr-focus]");
  const focusHome = focus ? document.createComment("sr-focus-home") : null;
  if (focus && focusHome) { focus.parentNode!.insertBefore(focusHome, focus); document.body.appendChild(focus); }
  const q = <T extends Element = HTMLElement>(sel: string) => (focus ? focus.querySelector<T>(sel) : null);
  const fbg = q("[data-sr-fbg]"), finner = q("[data-sr-finner]"), fstage = q("[data-sr-fstage]");
  const fname = q("[data-sr-fname]"), fprice = q("[data-sr-fprice]"), fidx = q("[data-sr-fidx]");
  const facName = q("[data-sr-factionname]"), facBtn = q<HTMLAnchorElement>("[data-sr-factionbtn]");
  const tabF = q("[data-sr-tab='front']"), tabB = q("[data-sr-tab='back']"), closeBtn = q(".sr-focus-close");
  let fGarment: HTMLElement | null = null, fAng = 0, fAngT = 0, fAnim = 0, fLast = 0, prevOverflow = "";
  let fCloseTimer: any = null, lastActive: Element | null = null, fSrc: HTMLElement | null = null, fState: St | null = null, fFlight: Animation | null = null, closing = false;
  const flying: HTMLElement[] = [];
  const isOpen = () => !!focus && focus.classList.contains("sr-focus-open");
  const fApply = () => { if (fGarment) fGarment.style.transform = `rotateY(${fAng.toFixed(2)}deg)`; };
  function fblendLoop(ts: number) {
    if (dead) return;
    if (!fLast) fLast = ts; const dt = Math.min(80, ts - fLast); fLast = ts;
    const d = fAngT - fAng, k = 1 - Math.exp(-dt / (TURN_MS * 0.22));
    if (Math.abs(d) < 0.4) fAng = fAngT; else fAng += d * k;
    fApply();
    if (fAng !== fAngT) fAnim = requestAnimationFrame(fblendLoop);
    else { if (fAng === -180) { fAng = fAngT = 180; fApply(); } fAnim = 0; fLast = 0; }
  }
  function setTabs(front: boolean) { tabF?.classList.toggle("sr-tab-on", front); tabB?.classList.toggle("sr-tab-on", !front); }
  function fgo(target: number) { fAngT = target; setTabs(target === 0); if (!fAnim) fAnim = requestAnimationFrame(fblendLoop); }
  let fDrag = false, fDragX = 0, fDragA = 0;
  function fEndDrag() { if (!fDrag) return; fDrag = false; fstage?.classList.remove("sr-dragging"); const t = Math.abs(fAng) < 90 ? 0 : fAng > 0 ? 180 : -180; fAngT = t; setTabs(t === 0); if (!fAnim) fAnim = requestAnimationFrame(fblendLoop); }
  if (fstage) {
    on(fstage, "pointerdown", (ev: PointerEvent) => { if (!fGarment || !isOpen() || closing) return; fDrag = true; fDragX = ev.clientX; fDragA = fAng; if (fAnim) { cancelAnimationFrame(fAnim); fAnim = 0; fLast = 0; } try { fstage.setPointerCapture(ev.pointerId); } catch {} fstage.classList.add("sr-dragging"); ev.preventDefault(); });
    on(fstage, "pointermove", (ev: PointerEvent) => { if (!fDrag) return; fAng = fAngT = clamp(fDragA + (ev.clientX - fDragX) * 0.45, -220, 220); fApply(); });
    on(fstage, "pointerup", fEndDrag); on(fstage, "pointercancel", fEndDrag); on(fstage, "lostpointercapture", fEndDrag);
  }
  function flight(fromRect: DOMRect, reverse: boolean, done?: () => void) {
    const to = fstage!.getBoundingClientRect(), gh = to.height * (0.98 / 1.02), sc = fromRect.height / (gh || 1);
    const dx = fromRect.left + fromRect.width / 2 - (to.left + to.width / 2), dy = fromRect.top - to.top;
    const lift = Math.min(90, Math.abs(dy) * 0.25 + 34);
    const start = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${sc.toFixed(4)})`;
    const mid = `translate(${(dx * 0.4).toFixed(1)}px,${(dy * 0.4 - lift).toFixed(1)}px) scale(${((sc + 1) / 2 * 1.03).toFixed(4)}) rotate(${dx > 0 ? -2.5 : 2.5}deg)`;
    const end = "translate(0px,0px) scale(1)";
    const frames = reverse ? [{ transform: end }, { transform: mid, offset: 0.5 }, { transform: start }] : [{ transform: start }, { transform: mid, offset: 0.5 }, { transform: end }];
    const a = fstage!.animate(frames, { duration: reverse ? 560 : 680, easing: reverse ? "cubic-bezier(.45,0,.55,1)" : "cubic-bezier(.22,.85,.3,1)", fill: "both" });
    if (done) a.onfinish = done; return a;
  }
  function resetFocusState() { if (fFlight) { try { fFlight.cancel(); } catch {} fFlight = null; } if (fCloseTimer) { clearTimeout(fCloseTimer); fCloseTimer = null; } if (fSrc) { fSrc.style.visibility = ""; fSrc = null; } closing = false; fstage?.classList.remove("sr-pop", "sr-fade"); }

  // quick add
  const qaOpts = q("[data-sr-qa-opts]"), qaBtn = q<HTMLButtonElement>("[data-sr-qa-btn]"), qaLbl = q("[data-sr-qa-lbl]"), qaMsg = q("[data-sr-qa-msg]");
  let qaSizes: string[] = [], qaSel = "", qaId = "";
  function qaSetup(s: St) {
    qaId = s.id; qaSizes = (s.it.dataset.sizes || "").split(",").filter(Boolean); qaSel = qaSizes[1] ?? qaSizes[0] ?? "";
    if (qaMsg) qaMsg.textContent = ""; qaBtn?.classList.remove("sr-done");
    focus?.classList.toggle("sr-split", qaSizes.length > 0);
    qaRender();
  }
  function qaRender() {
    if (!qaOpts) return; qaOpts.innerHTML = "";
    if (!qaSizes.length) return;
    const row = document.createElement("div"); row.className = "sr-qa-opt";
    const lab = document.createElement("div"); lab.className = "sr-qa-optname"; lab.textContent = "Size";
    const pills = document.createElement("div"); pills.className = "sr-qa-pills";
    qaSizes.forEach((val) => { const b = document.createElement("button"); b.type = "button"; b.className = "sr-pill"; b.textContent = val; b.setAttribute("aria-pressed", qaSel === val ? "true" : "false"); b.addEventListener("click", () => { qaSel = val; qaBtn?.classList.remove("sr-done"); if (qaMsg) qaMsg.textContent = ""; qaRender(); }); pills.appendChild(b); });
    row.appendChild(lab); row.appendChild(pills); qaOpts.appendChild(row);
    if (qaLbl) qaLbl.textContent = "Add to bag";
    if (qaBtn) qaBtn.disabled = !qaSel;
  }
  function qaAdd() {
    if (!qaSel || !qaBtn) return;
    o.onAdd?.(qaId, qaSel);
    qaBtn.classList.add("sr-done"); if (qaLbl) qaLbl.textContent = "Added to bag";
    flyToCart();
    later(() => { qaBtn.classList.remove("sr-done"); if (qaLbl) qaLbl.textContent = "Add to bag"; }, 2600);
  }
  if (qaBtn) on(qaBtn, "click", (e: Event) => { e.preventDefault(); qaAdd(); });
  function flyToCart() {
    if (reduceMotion || !canAnimate || !fstage) return;
    const img = fstage.querySelector<HTMLImageElement>('.sr-view[data-sr-pos="1"] img'); if (!img) return;
    const from = img.getBoundingClientRect(); if (!from.width) return;
    const target = document.querySelector<HTMLElement>("[data-cart-icon]");
    const tr = target ? target.getBoundingClientRect() : { left: innerWidth - 48, top: 18, width: 24, height: 24 };
    const f = document.createElement("img"); f.src = img.currentSrc || img.src; f.alt = ""; f.className = "sr-fly";
    Object.assign(f.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
    document.body.appendChild(f); flying.push(f);
    const dx = tr.left + tr.width / 2 - (from.left + from.width / 2), dy = tr.top + tr.height / 2 - (from.top + from.height / 2);
    const a = f.animate([
      { transform: "translate(0,0) scale(.9)", opacity: 0.95 },
      { transform: `translate(${dx * 0.55}px,${dy * 0.55 - 70}px) scale(.32) rotate(-8deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${dx}px,${dy}px) scale(.04) rotate(-14deg)`, opacity: 0.3 },
    ], { duration: 820, easing: "cubic-bezier(.5,0,.3,1)" });
    a.onfinish = () => { f.remove(); flying.splice(flying.indexOf(f), 1); target?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.28)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" }); };
  }

  function openFocus(s: St, srcEl?: HTMLElement) {
    if (!focus || !fstage) return;
    resetFocusState(); srcEl = srcEl || s.it; lastActive = document.activeElement;
    fstage.innerHTML = "";
    const clone = s.it.cloneNode(true) as HTMLElement;
    clone.removeAttribute("tabindex"); clone.removeAttribute("role"); clone.removeAttribute("aria-label"); clone.removeAttribute("data-sr-item");
    clone.classList.remove("sr-live"); clone.style.setProperty("--sr-p", "1"); clone.style.setProperty("--sr-sw", "0deg");
    clone.style.translate = ""; clone.style.width = ""; clone.style.visibility = "";
    clone.querySelectorAll<HTMLElement>(".sr-view").forEach((v) => { v.style.transform = ""; v.style.opacity = ""; });
    clone.querySelectorAll("img").forEach((im) => { im.removeAttribute("loading"); im.removeAttribute("fetchpriority"); });
    const showBack = s.face === "back"; const cg = clone.querySelector<HTMLElement>(".sr-garment");
    if (cg) cg.style.transform = showBack ? "rotateY(180deg)" : "rotateY(0deg)";
    fstage.appendChild(clone); fGarment = cg; fAng = fAngT = showBack ? 180 : 0; setTabs(!showBack);
    const name = s.it.dataset.name || "", price = s.it.dataset.price || "";
    if (fname) fname.textContent = name; if (fprice) fprice.textContent = price;
    if (fidx) fidx.textContent = pad2(s.it.dataset.idx || "1") + " / " + pad2(TOTAL);
    focus.setAttribute("aria-label", name || "Product view");
    if (facName) facName.textContent = name;
    if (facBtn) { facBtn.href = s.it.dataset.url || "#"; }
    qaSetup(s);
    const srcG = srcEl.querySelector<HTMLElement>(".sr-garment"); const fromRect = srcG ? srcG.getBoundingClientRect() : null;
    try { prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden"; } catch {}
    focus.classList.add("sr-focus-open"); focus.setAttribute("aria-hidden", "false"); focus.scrollTop = 0; fState = s;
    const inView = (r: DOMRect | null) => !!r && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    if (canAnimate && !reduceMotion && inView(fromRect)) { fSrc = srcEl; srcEl.style.visibility = "hidden"; fFlight = flight(fromRect!, false); }
    else { void fstage.offsetWidth; fstage.classList.add("sr-pop"); }
    requestAnimationFrame(() => focus.classList.add("sr-focus-in"));
    (closeBtn as HTMLElement | null)?.focus?.({ preventScroll: true });
    if (!fAnim) fAnim = requestAnimationFrame(fblendLoop);
  }
  function landBack(src: HTMLElement, s: St | null) {
    impulse(src, (Math.random() > 0.5 ? 1 : -1) * 40);
    if (s && src === s.it && s !== curHover && !mobOn()) { s.p = 1; s.t = 0; kick(); }
  }
  function closeFocus() {
    if (!isOpen() || closing || !focus || !fstage) return;
    closing = true;
    if (fAnim) { cancelAnimationFrame(fAnim); fAnim = 0; fLast = 0; }
    fDrag = false; fstage.classList.remove("sr-dragging");
    focus.classList.remove("sr-focus-in"); focus.setAttribute("aria-hidden", "true");
    try { document.body.style.overflow = prevOverflow; } catch {}
    const src = fSrc, s = fState;
    const srcG = src && src.isConnected ? src.querySelector<HTMLElement>(".sr-garment") : null;
    const r = srcG ? srcG.getBoundingClientRect() : null;
    const finish = () => { if (fFlight) { try { fFlight.cancel(); } catch {} fFlight = null; } focus.classList.remove("sr-focus-open"); fstage.classList.remove("sr-pop", "sr-fade"); fstage.innerHTML = ""; fGarment = null; fCloseTimer = null; closing = false; };
    const inView = !!r && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    if (src && inView && canAnimate && !reduceMotion) {
      if (fFlight) { try { fFlight.cancel(); } catch {} }
      fFlight = flight(r!, true, () => { if (dead) return; src.style.visibility = ""; fSrc = null; landBack(src, s); releaseTapBack(); finish(); });
    } else { if (src) src.style.visibility = ""; fSrc = null; fstage.classList.add("sr-fade"); releaseTapBack(); fCloseTimer = setTimeout(finish, 320); }
    (lastActive as HTMLElement | null)?.focus?.({ preventScroll: true });
  }
  if (closeBtn) on(closeBtn, "click", (e: Event) => { e.preventDefault(); e.stopPropagation(); closeFocus(); });
  if (focus) on(focus, "click", (e: MouseEvent) => { if (e.target === focus || e.target === fbg || e.target === finner) closeFocus(); });
  on(document, "keydown", (e: KeyboardEvent) => {
    if (!isOpen() || closing) return;
    if (e.key === "Escape") { closeFocus(); return; }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") fgo(fAngT === 0 ? 180 : 0);
  });
  if (tabF) on(tabF, "click", () => fgo(0)); if (tabB) on(tabB, "click", () => fgo(180));

  /* ---- progress ---- */
  const progEl = sec.querySelector<HTMLElement>("[data-sr-prog]");
  const loopGeom = () => { const pad = rackPad(), view = Math.max(1, rack.clientWidth - pad * 2); return { pad, view, frac: clamp(view / (slSetW || 1), 0.04, 1) }; };
  function updateProg() {
    if (!progEl) return;
    if (slOn && slSetW > 0 && items[0]) {
      const g = loopGeom(); let pos = ((rack.scrollLeft + g.pad - items[0].offsetLeft) / slSetW) % 1; if (pos < 0) pos += 1;
      const main = Math.min(g.frac, 1 - pos);
      progEl.style.setProperty("--sr-pl", (pos * 100).toFixed(2) + "%"); progEl.style.setProperty("--sr-pw", (main * 100).toFixed(2) + "%"); progEl.style.setProperty("--sr-pw2", (Math.max(0, g.frac - main) * 100).toFixed(2) + "%");
      progEl.classList.toggle("sr-prog-off", g.frac >= 0.995); return;
    }
    const sw = rack.scrollWidth, cw = rack.clientWidth, frac = sw > 0 ? Math.min(1, cw / sw) : 1, ratio = sw - cw > 0 ? rack.scrollLeft / (sw - cw) : 0;
    progEl.style.setProperty("--sr-pl", (ratio * (1 - frac) * 100).toFixed(2) + "%"); progEl.style.setProperty("--sr-pw", (frac * 100).toFixed(2) + "%"); progEl.style.setProperty("--sr-pw2", "0%");
    progEl.classList.toggle("sr-prog-off", frac >= 0.995);
  }
  function progTo(x: number, smooth: boolean) {
    if (!progEl) return;
    const r = progEl.getBoundingClientRect(), f = clamp((x - r.left) / (r.width || 1), 0, 1);
    let left: number;
    if (slOn && slSetW > 0) { const g = loopGeom(); left = items[0].offsetLeft - g.pad + (f - g.frac / 2) * slSetW; } else left = f * (rack.scrollWidth - rack.clientWidth);
    if (smooth && !reduceMotion) rack.scrollTo({ left, behavior: "smooth" }); else rack.scrollLeft = left;
  }
  if (progEl) {
    let pDrag = false;
    on(progEl, "pointerdown", (e: PointerEvent) => { pDrag = true; stopGlide(); try { progEl.setPointerCapture(e.pointerId); } catch {} progTo(e.clientX, true); e.preventDefault(); });
    on(progEl, "pointermove", (e: PointerEvent) => { if (pDrag && e.buttons) progTo(e.clientX, false); });
    on(progEl, "pointerup", () => { pDrag = false; }); on(progEl, "pointercancel", () => { pDrag = false; });
  }

  /* ---- rail scroll ---- */
  let mxL = 0, mxT = 0;
  on(rack, "scroll", () => {
    updateProg(); kickLayout(80);
    if (!swingOn) return;
    const now = performance.now(); if (now - mxT < 60) return;
    const x = rack.scrollLeft, dt = now - mxT, dx = x - mxL; mxL = x; mxT = now;
    if (dt > 300 || Math.abs(dx) > 600 || !dx) return;
    const sp = dx / dt;
    visibleRailItems(0).forEach((el, i) => impulse(el, clamp(-sp * 16, -30, 30) * (0.85 + (i % 3) * 0.1)));
  }, { passive: true });

  /* ---- desktop drag-glide ---- */
  let glideRaf = 0;
  const stopGlide = () => { if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = 0; } };
  function glide(v: number) {
    stopGlide(); if (reduceMotion) return; let last = 0;
    const step = (ts: number) => {
      if (dead) return; const dt = last ? Math.min(40, ts - last) : 16; last = ts;
      rack.scrollLeft -= v * dt; v *= Math.pow(0.94, dt / 16);
      const max = rack.scrollWidth - rack.clientWidth;
      if (Math.abs(v) < 0.02 || rack.scrollLeft <= 0 || rack.scrollLeft >= max) { glideRaf = 0; return; }
      glideRaf = requestAnimationFrame(step);
    };
    glideRaf = requestAnimationFrame(step);
  }
  on(rack, "pointerdown", (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || mobOn()) return;
    if (rack.scrollWidth - rack.clientWidth < 2) return;
    stopGlide(); drag = { x: e.clientX, sl: rack.scrollLeft, t: performance.now(), lx: e.clientX, v: 0, id: e.pointerId }; dragMoved = false; e.preventDefault();
  });
  on(window, "pointermove", (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!dragMoved && Math.abs(dx) < 6) return;
    if (!dragMoved) { dragMoved = true; rack.classList.add("sr-dragging"); setHover(null); try { rack.setPointerCapture(drag.id); } catch {} }
    const now = performance.now(), dt = Math.max(1, now - drag.t);
    drag.v = drag.v * 0.6 + ((e.clientX - drag.lx) / dt) * 0.4; drag.t = now; drag.lx = e.clientX;
    rack.scrollLeft = drag.sl - dx;
  });
  function endDrag(e?: PointerEvent) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null; rack.classList.remove("sr-dragging");
    if (dragMoved) { if (performance.now() - d.t < 90) glide(d.v); later(() => { dragMoved = false; }, 0); }
  }
  on(window, "pointerup", endDrag); on(window, "pointercancel", endDrag);
  on(rack, "click", (e: Event) => { if (dragMoved) { e.preventDefault(); e.stopPropagation(); dragMoved = false; } }, true);
  on(rack, "dragstart", (e: Event) => e.preventDefault());
  on(rack, "wheel", stopGlide, { passive: true });

  /* ---- breeze ---- */
  function breeze() {
    if (dead) return;
    if (BREEZE && swingOn && visible && !document.hidden && !curHover) {
      const vis = visibleRailItems(0);
      if (vis.length) { const k = Math.floor(Math.random() * vis.length), dir = Math.random() > 0.5 ? 1 : -1; impulse(vis[k], dir * (14 + Math.random() * 10)); if (vis[k + 1]) later(() => impulse(vis[k + 1], dir * 8), 160); }
    }
    later(breeze, 3800 + Math.random() * 3200);
  }
  later(breeze, 2600);

  /* ---- endless loop ---- */
  const setW = () => { const gap = rackGap(); return states.reduce((w, s) => w + restW(s) + gap, 0); };
  function needLoop() { if (!LOOP || items.length < 2) return false; const view = rack.clientWidth - rackPad() * 2; return setW() - rackGap() > view + 2; }
  function loopCheck() { const want = needLoop(); if (want && !slOn) slSetup(); else if (!want && slOn) slTeardown(); }
  function slNorm() {
    if (!slOn || slSetW <= 0 || !slClones.length) return;
    if (tapSel || tapBack || curHover || isOpen() || performance.now() < quietUntil) return;
    const start = items[0].offsetLeft, relative = rack.scrollLeft + rack.clientWidth / 2 - start;
    if (relative >= -1 && relative < slSetW + 1) return;
    const shift = Math.floor(relative / slSetW) * slSetW; if (!shift) return;
    rack.scrollLeft -= shift; if (drag) drag.sl -= shift; mxL = rack.scrollLeft; updateProg();
  }
  function slSyncWidths() { cloneStates.forEach((cs) => { const oo = cs.orig; cs.asp = oo.asp; cs.flip = oo.flip; cs.hpx = oo.hpx; applyWidth(cs, cs.t); }); slSetW = setW(); }
  const touchMode = () => mobOn() || !fineHover || (!!lastPtr && lastPtr !== "mouse");
  function slSetup() {
    if (slOn || items.length < 2) return; slOn = true;
    rack.classList.add("sr-looping", "sr-instant");
    const cycle = setW();
    const reach = touchMode() ? Math.max(6000, rack.clientWidth * 12) : rack.clientWidth * 2;
    let sideSets = Math.max(2, Math.ceil(reach / Math.max(60, cycle)) + 1);
    sideSets = Math.min(sideSets, Math.max(2, Math.floor(160 / items.length)));
    const before = document.createDocumentFragment();
    for (let copy = 0; copy < sideSets * 2; copy++) {
      items.forEach((it, k) => {
        const c = it.cloneNode(true) as HTMLElement;
        c.setAttribute("data-sr-clone", "1"); c.removeAttribute("data-sr-item"); c.setAttribute("tabindex", "-1"); c.setAttribute("aria-hidden", "true");
        c.style.visibility = ""; c.style.translate = ""; c.style.setProperty("--sr-p", "0"); c.style.setProperty("--sr-sw", "0deg"); c.classList.remove("sr-live");
        c.querySelectorAll("img").forEach((im) => { im.loading = "lazy"; im.decoding = "async"; im.removeAttribute("fetchpriority"); });
        const oo = states[k], cg = c.querySelector<HTMLElement>(".sr-garment")!;
        const cs: St = { it: c, g: cg, views: viewsOf(cg), p: 0, t: 0, asp: oo.asp, flip: oo.flip, hpx: oo.hpx, face: oo.face, orig: oo, id: oo.id };
        blend(cs.views, 0); cs.views.forEach((v) => { v.el.style.transform = ""; }); cg.style.transform = "";
        (c as any)._srSt = cs;
        c.addEventListener("click", (e) => itemTap(e, cs));
        if (copy < sideSets) before.appendChild(c); else rack.appendChild(c);
        slClones.push(c); cloneStates.push(cs);
      });
    }
    rack.insertBefore(before, items[0]);
    slSyncWidths(); void rack.offsetWidth;
    rack.scrollLeft = sideSets * slSetW; mxL = rack.scrollLeft; railList = null; straightDone = false;
    requestAnimationFrame(() => { rack.classList.remove("sr-instant"); kickLayout(120); });
  }
  function slTeardown() {
    if (!slOn) return; slOn = false; rack.classList.remove("sr-looping");
    slClones.forEach((c) => c.remove()); slClones = []; slSetW = 0;
    if (tapSel && tapSel.orig !== tapSel) { tapSel = null; setPeek(null); }
    if (tapBack && tapBack.orig !== tapBack) tapBack = null;
    if (curHover && curHover.orig !== curHover) { curHover = null; setPeek(null); }
    cloneStates = []; railList = null; straightDone = false; rack.scrollLeft = 0;
  }
  let slScrollRaf = 0, slTouching = false, slIdleT: any = null;
  function slSettle() { if (slIdleT) clearTimeout(slIdleT); slIdleT = setTimeout(() => { slIdleT = null; if (dead || !slOn || slTouching) return; slNorm(); updateProg(); }, 160); }
  on(rack, "scroll", () => { if (!slOn) return; if (touchMode()) slSettle(); if (slScrollRaf) return; slScrollRaf = requestAnimationFrame(() => { slScrollRaf = 0; if (dead || !slOn) return; if (!touchMode()) slNorm(); }); }, { passive: true });
  on(rack, "touchstart", () => { slTouching = true; if (slIdleT) { clearTimeout(slIdleT); slIdleT = null; } if (slOn) slNorm(); }, { passive: true });
  const slTouchEnd = () => { slTouching = false; if (slOn) slSettle(); };
  on(rack, "touchend", slTouchEnd, { passive: true }); on(rack, "touchcancel", slTouchEnd, { passive: true });
  on(rack, "mouseleave", () => { if (!slOn) return; if (slNormTimer) clearTimeout(slNormTimer); slNormTimer = setTimeout(() => { if (!dead) slNorm(); }, HOVER_MS + 200); });
  let tapGesture: { x: number; y: number } | null = null;
  on(rack, "touchstart", (e: TouchEvent) => { tapGesture = slOn && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  on(rack, "touchmove", (e: TouchEvent) => { if (!tapGesture || e.touches.length !== 1) return; const dx = e.touches[0].clientX - tapGesture.x, dy = e.touches[0].clientY - tapGesture.y; if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { tapGesture = null; if (tapSel) setTapped(null); } }, { passive: true });
  on(window, "load", () => { if (slOn) { slSyncWidths(); updateProg(); } });

  /* ---- observe / start ---- */
  let io: IntersectionObserver | null = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((entries) => {
      const en = entries[0]; visible = en ? en.isIntersecting : true;
      if (en && en.isIntersecting && en.intersectionRatio >= 0.2 && !dropped && !dropWaiting) { dropWaiting = true; railReady(1500, dropIn); }
    }, { threshold: [0, 0.2] });
    io.observe(sec);
  }
  initWidths();
  on(window, "load", queueWidths);
  let resizeW = innerWidth;
  on(window, "resize", () => { const w = innerWidth; if (mobOn() && w === resizeW) return; resizeW = w; queueWidths(); });
  rack.querySelectorAll<HTMLImageElement>(".sr-view img[src]").forEach((im) => { if (!(im.complete && im.naturalWidth > 0)) on(im, "load", queueWidths, { once: true }); });
  on(mobMQ, "change", () => { kickLayout(300); queueWidths(); });

  return function destroy() {
    dead = true;
    if (isOpen()) { try { document.body.style.overflow = prevOverflow; } catch {} }
    listeners.forEach(([t, ty, fn, opt]) => t.removeEventListener(ty, fn, opt));
    [rafId, layRaf, swingRaf, fAnim, slScrollRaf, ctrRaf, glideRaf].forEach((r) => r && cancelAnimationFrame(r));
    if (fFlight) { try { fFlight.cancel(); } catch {} }
    flying.forEach((f) => f.remove());
    [peekTimer, fCloseTimer, slNormTimer, slIdleT, ...timers].forEach((t) => t && clearTimeout(t));
    io?.disconnect();
    if (focus && focusHome?.parentNode) { focus.classList.remove("sr-focus-open", "sr-focus-in"); focusHome.parentNode.replaceChild(focus, focusHome); }
    else focus?.remove();
  };
}
