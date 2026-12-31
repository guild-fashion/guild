"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { dropGarment } from "@/lib/catalog";
import { CartProvider } from "./CartContext";

// The bag only exists once a shirt can be bought outright. Until then no page loads it.
const CartDrawer = dynamic(() => import("./CartDrawer").then((m) => m.CartDrawer), { ssr: false });
const MascotMoment = dynamic(() => import("./MascotMoment").then((m) => m.MascotMoment), { ssr: false });

/** Bag state, bag drawer and the add-to-bag spider, shared by every page. */
export function StoreProviders({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      {children}
      {dropGarment && <CartDrawer />}
      {dropGarment && <MascotMoment />}
    </CartProvider>
  );
}
