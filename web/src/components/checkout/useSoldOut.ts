"use client";

import { useCallback, useEffect, useState } from "react";
import { drop } from "@/lib/catalog";
import { getSoldOut } from "./api";

/** Sizes that are gone: what data/drop.ts says until the server answers, then both. */
export function useSoldOut() {
  const [gone, setGone] = useState<string[]>([]);
  const refresh = useCallback(() => getSoldOut().then((sizes) => { if (sizes) setGone(sizes); }), []);
  useEffect(() => { refresh(); }, [refresh]);

  const sizes = drop.sizes.filter((s) => drop.soldOut.includes(s) || gone.includes(s));
  return { sizes, all: sizes.length === drop.sizes.length, refresh, markAll: () => setGone(drop.sizes) };
}
