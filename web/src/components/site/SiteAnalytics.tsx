"use client";

import { Analytics } from "@vercel/analytics/next";

/** Booking links are private, so those page views are never sent. */
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => (event.url.includes("/booking/") ? null : event)} />;
}
