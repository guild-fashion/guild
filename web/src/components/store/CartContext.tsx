"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { GARMENTS, type Garment } from "@/data/garments";

const STORAGE_KEY = "guild_cart_v2";

export interface CartLine {
  /** `${garmentId}-${size}` */
  lineId: string;
  garmentId: string;
  size: string;
  qty: number;
  /**
   * Snapshot of the garment at add time. Lets API products (not in the bundled
   * GARMENTS list) survive reloads. Demo garments are re-resolved from GARMENTS
   * so copy/price edits propagate.
   */
  snapshot: Garment;
}

interface CartState {
  lines: CartLine[];
  isOpen: boolean;
  /** Set each time something is added; drives the mascot moment. */
  lastAdded: { garment: Garment; size: string; at: number; suggestions?: Garment[] } | null;
}

interface CartApi extends CartState {
  /**
   * @param suggestions optional pre-resolved "pairs well with" garments. If
   * omitted, the mascot resolves `garment.pairsWith` against the demo set.
   */
  add: (garment: Garment, size: string, qty?: number, suggestions?: Garment[]) => void;
  remove: (lineId: string) => void;
  setQty: (lineId: string, qty: number) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
  dismissLastAdded: () => void;
  itemCount: number;
  subtotal: number;
  mrpTotal: number;
  resolved: (CartLine & { garment: Garment })[];
}

const CartContext = createContext<CartApi | null>(null);

function load(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartLine[];
    // Keep lines that carry a snapshot (or still exist in the demo set).
    return parsed.filter((l) => l.snapshot || GARMENTS.some((g) => g.id === l.garmentId));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  // Server renders [] ; client re-reads storage once after mount via the
  // external-store subscription below so SSR markup and first client paint match.
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartState["lastAdded"]>(null);
  const hydratedRef = useRef(false);

  // Hydrate from localStorage exactly once, as a subscription callback (not a
  // synchronous setState in the effect body).
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      hydratedRef.current = true;
      const stored = load();
      if (stored.length) setLines(stored);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Persist on change (skip until hydration has happened so we don't clobber storage with []).
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* quota / private mode — ignore */
    }
  }, [lines]);

  const add = useCallback((garment: Garment, size: string, qty = 1, suggestions?: Garment[]) => {
    const lineId = `${garment.id}-${size}`;
    setLines((prev) => {
      const existing = prev.find((l) => l.lineId === lineId);
      if (existing) {
        return prev.map((l) => (l.lineId === lineId ? { ...l, qty: l.qty + qty } : l));
      }
      return [...prev, { lineId, garmentId: garment.id, size, qty, snapshot: garment }];
    });
    setLastAdded({ garment, size, at: Date.now(), suggestions });
  }, []);

  const remove = useCallback((lineId: string) => {
    setLines((prev) => prev.filter((l) => l.lineId !== lineId));
  }, []);

  const setQty = useCallback((lineId: string, qty: number) => {
    setLines((prev) =>
      qty <= 0
        ? prev.filter((l) => l.lineId !== lineId)
        : prev.map((l) => (l.lineId === lineId ? { ...l, qty } : l)),
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const dismissLastAdded = useCallback(() => setLastAdded(null), []);

  const resolved = useMemo(
    () =>
      lines
        .map((l) => {
          const garment = GARMENTS.find((g) => g.id === l.garmentId) ?? l.snapshot;
          return garment ? { ...l, garment } : null;
        })
        .filter((x): x is CartLine & { garment: Garment } => x !== null),
    [lines],
  );

  const itemCount = useMemo(() => lines.reduce((n, l) => n + l.qty, 0), [lines]);
  const subtotal = useMemo(
    () => resolved.reduce((n, l) => n + l.garment.price * l.qty, 0),
    [resolved],
  );
  const mrpTotal = useMemo(
    () => resolved.reduce((n, l) => n + l.garment.mrp * l.qty, 0),
    [resolved],
  );

  const value = useMemo<CartApi>(
    () => ({
      lines,
      isOpen,
      lastAdded,
      add,
      remove,
      setQty,
      clear,
      open,
      close,
      dismissLastAdded,
      itemCount,
      subtotal,
      mrpTotal,
      resolved,
    }),
    [lines, isOpen, lastAdded, add, remove, setQty, clear, open, close, dismissLastAdded, itemCount, subtotal, mrpTotal, resolved],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
