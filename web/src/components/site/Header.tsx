"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import { useCart } from "@/components/store/CartContext";
import { dropGarment } from "@/lib/catalog";

const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Visit" },
];

export function Header() {
  const pathname = usePathname();
  const { open, itemCount } = useCart();
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-guild-black/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <Link href="/" aria-label="Guild home" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/logo-wordmark.webp" alt="Guild" className="h-7 w-auto md:h-8" />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {NAV.map((n) => {
            const active = pathname === n.href || pathname.startsWith(n.href + "/");
            return (
              <Link
                key={n.href}
                href={n.href}
                className={clsx(
                  "text-xs font-semibold uppercase tracking-[0.2em] transition",
                  active ? "text-guild-red-glow" : "text-guild-bone/80 hover:text-guild-bone",
                )}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {dropGarment && <button
            onClick={open}
            data-cart-icon
            aria-label={`Bag with ${itemCount} items`}
            className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-semibold uppercase tracking-wider transition hover:bg-white/10"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span className="hidden sm:inline">Bag</span>
            {itemCount > 0 && (
              <span className="rounded-full bg-guild-red px-1.5 py-px text-[10px] font-bold leading-tight text-white">{itemCount}</span>
            )}
          </button>}
          <button
            onClick={() => setMenu((v) => !v)}
            aria-label="Menu"
            aria-expanded={menu}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 md:hidden"
          >
            <span className="flex flex-col items-end gap-1.5">
              <span className={clsx("h-[1.5px] w-5 bg-white transition", menu && "translate-y-[3.5px] rotate-45")} />
              <span className={clsx("h-[1.5px] bg-white transition", menu ? "w-5 -translate-y-[3.5px] -rotate-45" : "w-3.5")} />
            </span>
          </button>
        </div>
      </div>

      {menu && (
        <nav className="border-t border-white/10 bg-guild-ink px-5 py-4 md:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setMenu(false)}
              className="display block py-2 text-3xl text-guild-bone hover:text-guild-red-glow"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
