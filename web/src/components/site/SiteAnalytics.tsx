"use client";

import { Analytics } from "@vercel/analytics/next";
import { answer } from "@/lib/visits";

/** Booking links are private, so those page views are never sent. Nor is anything after a "no". */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (event.url.includes("/booking/") || answer() === "no" ? null : event)} />;
}
