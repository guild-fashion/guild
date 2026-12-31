"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { TOTAL_SHIRTS } from "@/data/drop";
import { drop, dropPath } from "@/lib/catalog";
import { site } from "@/lib/site";
import { OrderPanel } from "./OrderPanel";
import { REVEAL_DONE } from "./RevealIntro";
import { setWorld } from "./WorldTheme";
import type { HomeScene } from "./homeScene";

const MIDDLE = 3;
/** Shapes for the mist to cover. These are not names: the real ones are not on the site. */
const COVERED = ["Mxrn Olwe", "Harrow Sil", "Vannto Er", "", "Osmer Tyn", "Lurid Anh", "Wellen Ro"];

const STORY = [
  { line: "White when it left the house.", note: "Nobody looked at it twice." },
  { line: "Brown by the end of the road.", note: "Rain, mud, and nobody stopping to help." },
  { line: "Cream by morning.", note: "It never washed back to white. That is the colour we sell." },
];

export function SevenRail() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const scene = useRef<HomeScene | null>(null);
  const [tapped, setTapped] = useState(false);
  const [beat, setBeat] = useState(-1); // -1 = still at the rail, 0..2 = story
  const [note, setNote] = useState<{ i: number } | null>(null);
  const open = tapped || beat >= 0;

  // Start on Sinful White, before anything is drawn.
  useEffect(() => {
    const el = rail.current!;
    const mid = el.children[MIDDLE] as HTMLElement;
    el.scrollLeft = mid.offsetLeft + mid.offsetWidth / 2 - el.clientWidth / 2;
    let gone = false;
    import("./homeScene")
      .then((m) => m.homeScene({ root: root.current!, stage: stage.current!, rail: el }))
      .then((s) => {
        if (gone) s?.stop();
        else if (s) {
          scene.current = s;
          if (document.documentElement.dataset.reveal !== undefined) s.hold();
        }
      })
      // Without WebGL the photos underneath stay visible and every link still works.
      .catch((e) => process.env.NODE_ENV === "development" && console.error("[rail]", e));
    return () => {
      gone = true;
      scene.current?.stop();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    const enter = () => scene.current?.enter();
    window.addEventListener(REVEAL_DONE, enter);
    return () => window.removeEventListener(REVEAL_DONE, enter);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const r = root.current;
      if (!r || !stage.current) return; // a last scroll event can arrive while leaving the page
      const p = (window.scrollY - r.offsetTop + 64) / Math.max(1, r.offsetHeight - stage.current.offsetHeight);
      setBeat(p < 0.05 ? -1 : p < 0.32 ? 0 : p < 0.64 ? 1 : 2);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    scene.current?.open(open);
    setWorld(open);
    return () => setWorld(false);
  }, [open]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 2600);
    return () => clearTimeout(t);
  }, [note]);

  const close = useCallback(() => {
    setTapped(false);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    if (!tapped) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    panel.current?.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", onKey);
  }, [tapped, close]);

  const tap = (i: number, el: HTMLElement) => {
    el.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    if (i === MIDDLE) return setTapped(true);
    scene.current?.surge(i);
    setNote({ i });
  };

  const grab = useRef<number | null>(null);
  const showPanel = tapped && beat < 0;

  return (
    <div ref={root} className="sw-home">
      <div
        ref={stage}
        className={clsx("sw-stage", open && "is-open")}
        onPointerDown={(e) => {
          if (open && !(e.target as HTMLElement).closest("a,button,.sw-panel")) grab.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (grab.current === null) return;
          scene.current?.drag(e.clientX - grab.current);
          grab.current = e.clientX;
        }}
        onPointerUp={() => { grab.current = null; scene.current?.release(); }}
        onPointerCancel={() => { grab.current = null; scene.current?.release(); }}
        onPointerLeave={() => { grab.current = null; scene.current?.release(); }}
      >
        <ul ref={rail} className="sw-rail scrollbar-none" aria-label="The seven shirts" inert={open}>
          {Array.from({ length: TOTAL_SHIRTS }, (_, i) => {
            const it = i === MIDDLE;
            return (
              <li key={i} data-shirt>
                <button
                  ref={it ? trigger : undefined}
                  type="button"
                  onClick={(e) => tap(i, e.currentTarget)}
                  aria-label={it ? `${drop.name}. Open` : `Shirt ${i + 1} of ${TOTAL_SHIRTS}, not revealed yet`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={it ? drop.images.frontSmall : "/images/sinful-white/veiled.webp"}
                    alt=""
                    width={560}
                    height={549}
                    draggable={false}
                    fetchPriority={it ? "high" : "low"}
                  />
                  <span className={it ? "sw-name" : "sw-name is-covered"} aria-hidden>
                    {it ? drop.name : COVERED[i]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="sw-intro" aria-hidden={open}>
          <h1>
            <span className="sw-brand">{site.name}</span>
            <span className="display">Made for the <span className="sw-red">outcast.</span></span>
          </h1>
          <p aria-live="polite">{note ? "Nobody has seen this one yet." : "Seven shirts. One is out. Tap the one you can see."}</p>
          <a href="#sizes" className="sw-hint">Sizes and pre-booking</a>
        </div>

        <div ref={panel} tabIndex={-1} className={clsx("sw-panel", showPanel && "is-on")} inert={!showPanel} aria-label={drop.name} role="region">
          <button type="button" className="sw-back" onClick={close}>Back to the rail</button>
          <h2 className="display">{drop.name}</h2>
          <p className="sw-desc">{drop.description}</p>
          <OrderPanel brief />
          <Link href={dropPath} className="sw-more">See it up close</Link>
        </div>

        {STORY.map((s, i) => (
          <div key={s.line} className={clsx("sw-beat", i === 2 && "is-dawn", beat === i && "is-on")} inert={beat !== i}>
            <p className="display">{s.line}</p>
            <p className="sw-beat-note">{s.note}</p>
            {i === 2 && <Link href={dropPath} className="sw-cta">See {drop.name}</Link>}
          </div>
        ))}
      </div>
    </div>
  );
}
