import Link from "next/link";
import { site, formatHours } from "@/lib/site";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "All pieces" },
      { href: "/shop/hoodies", label: "Hoodies" },
      { href: "/shop/shirts", label: "Shirts" },
      { href: "/shop/outerwear", label: "Outerwear" },
      { href: "/size-guide", label: "Size guide" },
    ],
  },
  {
    title: "Guild",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Visit & contact" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Policies",
    links: [
      { href: "/policies/shipping", label: "Shipping" },
      { href: "/policies/returns", label: "Returns & exchanges" },
      { href: "/policies/privacy", label: "Privacy" },
      { href: "/policies/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-guild-ink text-guild-bone">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        {/* Brand + outlets */}
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/brand/logo-wordmark.png" alt="Guild" className="h-9 w-auto" />
          <p className="mt-4 max-w-xs text-sm text-guild-ash">{site.tagline}. Gender-neutral fits, built for the street.</p>

          <div className="mt-8 space-y-6">
            {site.outlets.map((o) => (
              <address key={o.id} className="not-italic text-sm">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-guild-red-glow">{o.badge}</p>
                <p className="mt-1 font-semibold">{site.name} — {o.label}</p>
                <p className="text-guild-ash">{o.address.street}</p>
                <p className="text-guild-ash">
                  {o.address.locality}, {o.address.region} {o.address.postalCode}
                </p>
                <p className="mt-1 text-guild-ash">Open daily {formatHours(o)}</p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  <a href={o.mapsUrl} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-guild-red-glow">
                    Directions
                  </a>
                  {o.phone && (
                    <a href={`tel:${o.phone}`} className="underline underline-offset-4 hover:text-guild-red-glow">
                      Call
                    </a>
                  )}
                  <a href={`mailto:${site.email}`} className="underline underline-offset-4 hover:text-guild-red-glow">
                    Email
                  </a>
                  <a href={site.instagram} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-guild-red-glow">
                    Instagram
                  </a>
                </p>
              </address>
            ))}
            <p className="text-xs text-guild-ash/70">More outlets coming. Follow Instagram for the next drop location.</p>
          </div>
        </div>

        {COLUMNS.map((c) => (
          <div key={c.title}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-guild-ash">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-guild-bone/85 transition hover:text-guild-red-glow">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-[11px] text-guild-ash md:flex-row md:items-center md:justify-between md:px-8">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p>Prices in INR, inclusive of GST. Ships across India.</p>
        </div>
      </div>
    </footer>
  );
}
