"use client";

import { Fragment, useEffect, useState } from "react";
import { LAUNCH_AT } from "@/lib/launch";

const opensAt = Date.parse(LAUNCH_AT);
const two = (n: number) => String(n).padStart(2, "0");

/** After zero, load the new site once the server really has it. The gap keeps everyone from asking at once. */
function openWhenReady(triesLeft: number): ReturnType<typeof setTimeout> {
  return setTimeout(async () => {
    const page = await fetch("/", { cache: "no-store" }).then((r) => (r.ok ? r.text() : ""), () => "");
    if (page && !page.includes("data-coming-soon")) window.location.reload();
    else if (triesLeft > 1) openWhenReady(triesLeft - 1);
  }, 1000 + Math.random() * 4000);
}

/** Hours, minutes and seconds to the launch. At zero it goes away, so it never sits on 00:00:00. */
export function Countdown() {
  const [left, setLeft] = useState<number | null>(null); // unknown until the page runs on the phone

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let waited = false;
    const tick = () => {
      const ms = opensAt - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms > 0) {
        waited = true;
        timer = setTimeout(tick, ms % 1000 || 1000);
      } else if (waited) openWhenReady(20);
    };
    timer = setTimeout(tick, 0);
    // A phone that was asleep shows the right time as soon as it wakes.
    const wake = () => { if (!document.hidden && opensAt > Date.now()) { clearTimeout(timer); tick(); } };
    document.addEventListener("visibilitychange", wake);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", wake); };
  }, []);

  if (left === 0) return null;
  const parts = [
    ["Hours", left === null ? "--" : two(Math.floor(left / 3600))],
    ["Minutes", left === null ? "--" : two(Math.floor(left / 60) % 60)],
    ["Seconds", left === null ? "--" : two(left % 60)],
  ];

  return (
    <div role="timer" aria-label="Opens 1 January 2027 at 12 am, India time" className="flex flex-col items-center gap-3">
      <div aria-hidden="true" className="flex items-start gap-2">
        {parts.map(([label, value], i) => (
          <Fragment key={label}>
            {i > 0 && <span className="display text-[2.5rem] leading-none text-guild-red">:</span>}
            <span className="flex min-w-[4.25rem] flex-col items-center gap-2">
              <span className="display flex text-[2.75rem] leading-none text-guild-bone">
                {[...value].map((digit, n) => <span key={n} className="w-[0.54em] text-center">{digit}</span>)}
              </span>
              <span className="text-[11px] text-guild-ash">{label}</span>
            </span>
          </Fragment>
        ))}
      </div>
      <p aria-hidden="true" className="text-sm text-guild-ash">1 January, 12 am</p>
    </div>
  );
}
