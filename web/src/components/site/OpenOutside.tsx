"use client";

import { useState } from "react";
import { IN_APP_STAY, outsideUrl } from "@/lib/inApp";
import { track } from "@/lib/visits";

/** Covers the page inside Instagram and other apps. lib/inApp.ts decides when it shows. */
export function OpenOutside() {
  const [tried, setTried] = useState(false);

  const leave = () => {
    setTried(true);
    track("cover_leave");
    location.href = outsideUrl(location.href, navigator.userAgent);
  };

  const stay = () => {
    track("cover_stay");
    try {
      sessionStorage.setItem(IN_APP_STAY, "1");
      // The home page starts again, so the film still plays.
      if (location.pathname === "/") return location.reload();
    } catch {}
    delete document.documentElement.dataset.inApp;
    track("page");
  };

  return (
    <div className="sw-outside" role="dialog" aria-modal="true" aria-labelledby="sw-outside-title">
      <div>
        <h2 id="sw-outside-title" className="display">Step outside.</h2>
        <p>Guild works best in your phone&apos;s own browser.</p>
        <button type="button" className="sw-cta" onClick={leave}>Open in my browser</button>
        <p role="status" className={tried ? "is-tried" : undefined}>
          {tried ? "Still here? " : "Or "}tap the three dots at the top, then &ldquo;Open in browser&rdquo;.
        </p>
        <button type="button" className="sw-stay" onClick={stay}>Stay here</button>
      </div>
    </div>
  );
}
