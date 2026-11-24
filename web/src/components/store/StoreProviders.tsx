"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, type ReactNode } from "react";
import { CartProvider } from "./CartContext";
import { CartDrawer } from "./CartDrawer";
import { MascotMoment } from "./MascotMoment";
import type { Garment } from "@/data/garments";

/**
 * Global store chrome: cart state, cart drawer and the add-to-bag mascot.
 * Lives in the root layout so the bag persists between the stage (/) and the
 * conventional pages (/shop, /products/...).
 *
 * On non-stage pages the mascot's "pairs well with" suggestions route to the
 * product page; on the stage the Stage component overrides this by rendering
 * its own drawer (see Stage.tsx).
 */
export function StoreProviders({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      {children}
      <CartDrawer />
      <GlobalMascot />
    </CartProvider>
  );
}

function GlobalMascot() {
  const router = useRouter();
  const pathname = usePathname();
  const onSelect = useCallback(
    (g: Garment) => router.push(`/products/${g.id}`),
    [router],
  );
  // The stage (/) mounts its own MascotMoment that opens the in-page drawer.
  if (pathname === "/") return null;
  return <MascotMoment onSelect={onSelect} />;
}
