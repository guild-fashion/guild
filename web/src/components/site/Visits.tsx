"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { answer, onAnswer, say, start, track, type Answer } from "@/lib/visits";

const useAnswer = () => useSyncExternalStore<Answer | "loading">(onAnswer, answer, () => "loading");

let lastPage = "";

/** Counts the pages opened, and asks once whether we may follow the visit. */
export function Visits() {
  const path = usePathname();
  const said = useAnswer();

  useEffect(() => {
    start();
    if (path === lastPage) return;
    lastPage = path;
    // Behind the "open in my browser" cover nobody has seen the page yet.
    track(document.documentElement.dataset.inApp === undefined ? "page" : "cover");
  }, [path]);

  // Never in the way of paying.
  if (said !== null || /^\/(checkout|booking)(\/|$)/.test(path)) return null;
  return (
    <section className="sw-ask" aria-label="Analytics">
      <p>We use analytics to improve our site. <Link href="/policies/privacy#your-visit">Privacy policy</Link></p>
      <div>
        <button type="button" onClick={() => say(true)}>Accept</button>
        <button type="button" onClick={() => say(false)}>Decline</button>
      </div>
    </section>
  );
}

/** On the privacy page: see the answer and change it as easily as it was given. */
export function VisitChoice() {
  const said = useAnswer();
  return (
    <div className="sw-choice">
      <p role="status">
        {said === "yes" ? "You accepted analytics on this device."
          : said === "no" ? "You declined. Nothing is counted on this device."
          : "You have not answered yet."}
      </p>
      <div>
        {said !== "yes" && <button type="button" onClick={() => say(true)}>Accept</button>}
        {said !== "no" && <button type="button" onClick={() => say(false)}>{said === "yes" ? "Stop, and delete my visits" : "Decline"}</button>}
      </div>
    </div>
  );
}
