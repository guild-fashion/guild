"use client";

import type { ReactNode } from "react";
import { CartProvider } from "./CartContext";
import { CartDrawer } from "./CartDrawer";
import { MascotMoment } from "./MascotMoment";

/** Bag state, bag drawer and the add-to-bag spider, shared by every page. */
export function StoreProviders({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      {children}
      <CartDrawer />
      <MascotMoment />
    </CartProvider>
  );
}
