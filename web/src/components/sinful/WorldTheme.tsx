"use client";

import { useEffect } from "react";

/** Puts the whole site (header, bag, footer) in Sinful White's colours while mounted. */
export function setWorld(on: boolean) {
  const el = document.documentElement;
  if (on) el.dataset.world = "sinful";
  else delete el.dataset.world;
}

export function WorldTheme() {
  useEffect(() => {
    setWorld(true);
    return () => setWorld(false);
  }, []);
  return null;
}
