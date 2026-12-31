import Link from "next/link";
import { drop, dropPath } from "@/lib/catalog";
import { formatHours, instagramHandle, primaryOutlet, site } from "@/lib/site";
import { FooterCanvas } from "./FooterCanvas";
import "./footer.css";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { href: dropPath, label: drop.name },
      { href: "/shop", label: "The seven" },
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
  const o = primaryOutlet;
  return (
    <footer className="foot">
      <FooterCanvas />
      <div className="foot-call">
        <h2 className="display">Six are still out in the rain</h2>
        <Link href={dropPath} className="foot-go">See the one that came home</Link>
      </div>
      <div className="foot-sky" data-foot-sky>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/logo-wordmark.webp" alt="Guild" width={480} height={156} loading="lazy" className="foot-still" />
      </div>
      <button type="button" data-foot-crow className="foot-crow" aria-label="Startle the crow" />
      <div className="foot-water" data-foot-water>
        <div className="foot-links">
          <address>
            <h3>{o.badge}</h3>
            <p>{site.name}, {o.label}</p>
            <p>{o.address.street}</p>
            <p>{o.address.locality}, {o.address.region} {o.address.postalCode}</p>
            <p>Open daily {formatHours(o)}</p>
            <p className="foot-row">
              <a href={o.mapsUrl} target="_blank" rel="noopener">Directions</a>
              {o.phone && <a href={`tel:${o.phone}`}>Call</a>}
              <a href={`mailto:${site.email}`}>Email</a>
              <a href={site.instagram} target="_blank" rel="noopener">{instagramHandle}</a>
            </p>
          </address>
          {COLUMNS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h3>{c.title}</h3>
              <ul>
                {c.links.map((l) => (
                  <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="foot-end">
          <p>© {new Date().getFullYear()} {site.name}</p>
          <p>Prices in INR, GST included. Ships across India.</p>
        </div>
      </div>
    </footer>
  );
}
