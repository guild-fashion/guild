import Link from "next/link";
import type { ReactNode } from "react";

const POLICIES = [
  { href: "/policies/shipping", label: "Shipping" },
  { href: "/policies/returns", label: "Returns & exchanges" },
  { href: "/policies/privacy", label: "Privacy" },
  { href: "/policies/terms", label: "Terms" },
];

export default function PoliciesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-10 md:grid-cols-[220px_1fr] md:px-8 md:pt-14">
      <nav aria-label="Policies" className="md:sticky md:top-24 md:self-start">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-guild-ash">Policies</p>
        <ul className="-mx-3 flex flex-wrap gap-x-1 md:mx-0 md:flex-col md:gap-1">
          {POLICIES.map((p) => (
            <li key={p.href} className="flex-shrink-0">
              <Link
                href={p.href}
                className="block rounded-lg px-3 py-2 text-sm text-guild-bone/80 transition hover:bg-white/5 hover:text-guild-bone"
              >
                {p.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
