"use client";

import { useEffect, useState } from "react";
import { Countdown } from "@/components/site/Countdown";
import { primaryOutlet, site } from "@/lib/site";

/**
 * Coming Soon — Guild branded, spider drops in, thread sways,
 * subtle red pulse, Instagram link. Shown by src/proxy.ts until launch.
 */
export function ComingSoon() {
  const [mounted, setMounted] = useState(false);
  const [spiderIn, setSpiderIn] = useState(false);
  const [textIn, setTextIn] = useState(false);

  useEffect(() => {
    const t0 = setTimeout(() => setMounted(true), 0);
    const t1 = setTimeout(() => setSpiderIn(true), 600);
    const t2 = setTimeout(() => setTextIn(true), 1400);
    return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div data-coming-soon className="relative flex min-h-dvh py-10 flex-col items-center justify-center overflow-hidden bg-guild-black select-none">
      {/* Animated red glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 50% 40% at 50% 38%, #c1121f22 0%, transparent 70%)",
          animation: "pulse-glow 4s ease-in-out infinite",
        }}
      />

      {/* Noise texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Logo — this is the H1: the brand name must exist as real text, not
          only as an image alt, or there is nothing to rank "Guild Fashion
          Store" against. Visual appearance is unchanged. */}
      <h1
        className="relative z-10 m-0 w-[60vw] max-w-[340px] transition-all duration-700"
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0) scale(1)" : "translateY(-20px) scale(1.1)",
        }}
      >
        <span className="sr-only">
          {site.name} — streetwear and hip-hop fashion in Kinnigoli, Mangalore
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/brand/logo-wordmark.png"
          alt={site.name}
          className="h-auto w-full drop-shadow-[0_4px_20px_rgba(193,18,31,0.3)]"
          aria-hidden="true"
        />
      </h1>

      {/* Spider dropping in on a thread */}
      <div
        className="relative z-10 mt-[-10px] flex flex-col items-center transition-all duration-1000 ease-out"
        style={{
          opacity: spiderIn ? 1 : 0,
          transform: spiderIn ? "translateY(0)" : "translateY(-80px)",
        }}
      >
        {/* Thread */}
        <div
          className="w-[1.5px] bg-guild-red"
          style={{
            height: spiderIn ? "60px" : "0px",
            transition: "height 0.8s cubic-bezier(0.3, 0.1, 0.2, 1)",
            animation: spiderIn ? "thread-sway 3s ease-in-out infinite" : "none",
            transformOrigin: "top center",
          }}
        />
        {/* Spider */}
        <div
          style={{
            animation: spiderIn ? "thread-sway 3s ease-in-out infinite, spider-bounce 2s ease-in-out infinite 1.5s" : "none",
            transformOrigin: "top center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/mascot/spider-hang.png"
            alt="Guild Spider"
            className="w-[100px] drop-shadow-[0_8px_24px_rgba(0,0,0,0.6)] md:w-[120px]"
            style={{
              clipPath: "inset(46% 0 0 0)",
              marginTop: "-69%",
            }}
          />
        </div>
      </div>

      {/* Text content */}
      <div
        className="relative z-10 mt-8 flex flex-col items-center gap-5 px-6 text-center transition-all duration-700"
        style={{
          opacity: textIn ? 1 : 0,
          transform: textIn ? "translateY(0)" : "translateY(20px)",
        }}
      >
        <h2
          className="display text-[clamp(2.2rem,10vw,4.5rem)] leading-[0.95] tracking-tight text-guild-bone"
        >
          Coming<br />
          <span className="text-guild-red">Soon</span>
        </h2>

        <Countdown />

        <p className="max-w-[380px] text-sm leading-relaxed text-guild-ash">
          We&apos;re stitching something fire. Streetwear that hits different —
          dropping online soon. Until then, visit {site.name} at{" "}
          {primaryOutlet.address.locality}, {primaryOutlet.address.region}.
        </p>

        {/* Instagram CTA */}
        <a
          href={site.instagram}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-2 flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-guild-bone/80 backdrop-blur-sm transition hover:border-guild-red/40 hover:bg-guild-red/10 hover:text-guild-bone"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-60 group-hover:opacity-100 transition">
            <rect x="2" y="2" width="20" height="20" rx="5" />
            <circle cx="12" cy="12" r="5" />
            <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" stroke="none" />
          </svg>
          Follow the drop
        </a>

        {/* Outlet NAP — crawlable address text. Must stay identical to the
            Google Business Profile and the JSON-LD in lib/jsonld.ts. */}
        <address className="mt-1 max-w-[320px] text-[11px] not-italic leading-relaxed text-guild-ash/50">
          {primaryOutlet.address.street}, {primaryOutlet.address.locality},{" "}
          {primaryOutlet.address.region} {primaryOutlet.address.postalCode}
          <br />
          <a href={`mailto:${site.email}`} className="hover:text-guild-ash">
            {site.email}
          </a>
        </address>
      </div>

      {/* Bottom red line accent */}
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-transparent via-guild-red to-transparent opacity-60" />

      <style>{`
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.8; }
        }
        @keyframes thread-sway {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(1.5deg); }
          75% { transform: rotate(-1.5deg); }
        }
        @keyframes spider-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(4px); }
        }
      `}</style>
    </div>
  );
}
