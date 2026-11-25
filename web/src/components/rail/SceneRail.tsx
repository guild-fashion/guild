"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/api";
import { RAIL_GARMENTS, RAIL_ORDER, garmentImages, type RailGarment } from "@/data/nike";
import { createSceneRail } from "./sceneRailEngine";
import "./scene-rail.css";

interface Props {
  caption?: string;
  captionDim?: string;
  heading?: string;
  onAdd?: (garment: RailGarment, size: string) => void;
}

/**
 * Scene Rail — the hero of the dev2 home page.
 * Markup is rendered once by React; sceneRailEngine.ts takes over the DOM.
 */
export function SceneRail({ caption = "New collection", captionDim = "Premium streetwear", heading = "Everything on the rail turns to face you. Hover a piece, drag the rod, or grab a size straight from the popup.", onAdd }: Props) {
  const ref = useRef<HTMLElement>(null);
  const onAddRef = useRef(onAdd);
  useEffect(() => { onAddRef.current = onAdd; }, [onAdd]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return createSceneRail(el, {
      hoverMs: 650, turnMs: 850, swing: 75, breeze: true, loop: true,
      shape: "curved", tilt: 3, sag: 30, finish: "chrome", vhDesktop: 90, vhMobile: 100,
      onAdd: (id, size) => { const g = RAIL_GARMENTS.find((x) => x.id === id); if (g) onAddRef.current?.(g, size); },
    });
  }, []);

  const byId = Object.fromEntries(RAIL_GARMENTS.map((g) => [g.id, g]));

  return (
    <section ref={ref} id="scene-rail" className="sr-sec sr-pre sr-has-bg" aria-label="New collection on the rail">
      {/* Guild room (batch 02). One per breakpoint so the painted rod sits under ours. */}
      <div className="sr-bg" aria-hidden>
        <picture>
          <source media="(min-width: 1280px)" srcSet="/images/stage/stage-desktop.jpg" />
          <source media="(min-width: 750px)" srcSet="/images/stage/stage-tablet.jpg" />
          <img src="/images/stage/stage-mobile.jpg" alt="" className="sr-bg-img" draggable={false} />
        </picture>
      </div>
      <div className="sr-ov" aria-hidden />
      <div className="sr-wrap">
        <div className="sr-top">
          <div className="sr-railcap">
            <span className="sr-railcap-red">{caption}</span>
            <span className="sr-railcap-sep" aria-hidden />
            <span className="sr-railcap-dim">{captionDim}</span>
          </div>
        </div>

        <div className="sr-stage">
          <svg className="sr-rodsvg" data-sr-rodsvg aria-hidden focusable="false" />
          <div className="sr-rack" data-sr-rack>
            {RAIL_ORDER.map((id, i) => {
              const g = byId[id];
              const img = garmentImages(g);
              return (
                <div
                  key={`${id}-${i}`}
                  className="sr-item"
                  data-sr-item
                  role="button"
                  tabIndex={0}
                  aria-label={g.name}
                  data-id={g.id}
                  data-name={g.name}
                  data-price={formatINR(g.price)}
                  data-url={g.url}
                  data-face={g.face}
                  data-sizes={g.sizes.join(",")}
                >
                  <div className="sr-garment">
                    <div className="sr-view" data-sr-pos="0">
                      
                      <img src={img.side} width={g.dims.side[0]} height={g.dims.side[1]} alt={`${g.name} – side`} loading={i < 8 ? "eager" : "lazy"} decoding="async" />
                    </div>
                    <div className="sr-view" data-sr-pos="1">
                      
                      <img src={img.front} width={g.dims.front[0]} height={g.dims.front[1]} alt={`${g.name} – front`} loading="lazy" decoding="async" />
                    </div>
                    <div className="sr-view" data-sr-pos="-1">
                      
                      <img src={img.back} width={g.dims.back[0]} height={g.dims.back[1]} alt={`${g.name} – back`} loading="lazy" decoding="async" />
                    </div>
                  </div>
                  <div className="sr-tag" aria-hidden>
                    <div className="sr-tag-inner">
                      <span className="sr-tag-face">{formatINR(g.price)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sr-foot">
          <div className="sr-peek" data-sr-peek>
            <span className="sr-peek-hint sr-hint-d">Hover a piece</span>
            <span className="sr-peek-hint sr-hint-m">Tap a piece · swipe the rail</span>
            <div className="sr-peek-info">
              <span className="sr-peek-name" data-sr-pname />
              <span className="sr-peek-price" data-sr-pprice />
            </div>
          </div>
          <div className="sr-prog" data-sr-prog aria-hidden><i /></div>
          <div className="sr-corner">
            <p className="sr-corner-h">{heading}</p>
            <div className="sr-cta-w">
              <Link href="/shop" className="sr-cta sr-cta-primary">
                Shop all
                <svg className="sr-cta-ar" viewBox="0 0 15 10" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M1 5h12M9 1l4 4-4 4" /></svg>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Focus view — moved to <body> by the engine */}
      <div className="sr-focus sr-sec" data-sr-focus role="dialog" aria-modal="true" aria-hidden="true" style={{ padding: "30px 20px", minHeight: 0 }}>
        <div className="sr-focus-bg" data-sr-fbg />
        <button type="button" className="sr-focus-close"><span>Close</span><span className="sr-x" aria-hidden /></button>
        <div className="sr-focus-inner" data-sr-finner>
          <div className="sr-focus-stagewrap">
            <div className="sr-focus-stage" data-sr-fstage />
          </div>
          <div className="sr-focus-meta">
            <div className="sr-focus-idx" data-sr-fidx />
            <div className="sr-focus-name" data-sr-fname />
            <div className="sr-focus-price" data-sr-fprice />
            <div className="sr-focus-tabs">
              <button type="button" className="sr-tab sr-tab-on" data-sr-tab="front">Front</button>
              <button type="button" className="sr-tab" data-sr-tab="back">Back</button>
            </div>
            <div className="sr-qa" data-sr-qa>
              <div data-sr-qa-opts />
              <button type="button" className="sr-qa-btn" data-sr-qa-btn><span data-sr-qa-lbl>Add to bag</span></button>
              <div className="sr-qa-msg" data-sr-qa-msg />
            </div>
            <div className="sr-focus-action">
              <span className="sr-focus-action-name" data-sr-factionname />
              <a className="sr-focus-action-btn" data-sr-factionbtn href="#">View product page</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
