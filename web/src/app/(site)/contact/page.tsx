import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { ContactForm } from "@/components/site/ContactForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site, formatHours, instagramHandle } from "@/lib/site";

export const metadata: Metadata = {
  title: `Visit us in ${primaryOutlet.label} — directions, hours & contact`,
  description: `${site.name}, ${primaryOutlet.badge.toLowerCase()}: ${primaryOutlet.address.street}, ${primaryOutlet.label} ${primaryOutlet.address.postalCode}. Open daily ${formatHours()}. Directions, phone, email and Instagram.`,
  alternates: { canonical: "/contact" },
};

const crumbs = [{ name: "Home", path: "/" }, { name: "Visit & contact", path: "/contact" }];

// Google Maps embed without an API key: search-mode embed URL.
const mapQuery = encodeURIComponent(
  `${site.name} ${primaryOutlet.address.street} ${primaryOutlet.address.locality} ${primaryOutlet.address.postalCode}`,
);
const mapSrc = `https://www.google.com/maps?q=${mapQuery}&output=embed`;

export default function ContactPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHeader
        eyebrow={`${primaryOutlet.badge} · ${primaryOutlet.label}`}
        title="Come see the rail"
        intro="Walk in, try things on, and get an honest opinion. Or send us a message and we'll get back within a day."
        crumbs={crumbs}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-20 md:grid-cols-2 md:px-8">
        {/* Outlet cards + map */}
        <div className="space-y-5">
          {site.outlets.map((o) => (
            <div key={o.id} className="rounded-2xl border border-white/10 bg-guild-ink p-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-guild-red-glow">{o.badge}</p>
              <h2 className="display mt-1 text-3xl text-guild-bone">{o.label}</h2>
              <address className="mt-3 not-italic text-sm text-guild-ash">
                <p>{o.address.street}</p>
                <p>{o.address.locality}, {o.address.region} {o.address.postalCode}</p>
              </address>

              <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-guild-ash">Hours</dt>
                  <dd className="mt-0.5 text-guild-bone">Daily · {formatHours(o)}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-guild-ash">Phone</dt>
                  <dd className="mt-0.5 text-guild-bone">
                    {o.phone ? <a href={`tel:${o.phone}`} className="hover:text-guild-red-glow">{o.phone}</a> : <span className="text-guild-ash">Coming soon</span>}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-guild-ash">Email</dt>
                  <dd className="mt-0.5 text-guild-bone"><a href={`mailto:${site.email}`} className="hover:text-guild-red-glow">{site.email}</a></dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-guild-ash">Instagram</dt>
                  <dd className="mt-0.5 text-guild-bone"><a href={site.instagram} target="_blank" rel="noopener" className="hover:text-guild-red-glow">{instagramHandle}</a></dd>
                </div>
              </dl>

              <a
                href={o.mapsUrl}
                target="_blank"
                rel="noopener"
                className="mt-6 inline-flex rounded-xl bg-guild-red px-5 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-guild-red-deep"
              >
                Get directions
              </a>
            </div>
          ))}

          <div className="overflow-hidden rounded-2xl border border-white/10">
            <iframe
              title={`Map to ${site.name} ${primaryOutlet.label}`}
              src={mapSrc}
              width="100%"
              height="320"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block grayscale-[0.4] contrast-[1.05]"
            />
          </div>

          <p className="text-xs text-guild-ash">
            Landmark: opposite Sarvajanika Ganapathi Katte, Kinnigoli. Take the stairs to the first floor of Star Plaza.
            About 25 minutes from Mangalore, 10 from Mulki.
          </p>
        </div>

        {/* Form */}
        <div>
          <ContactForm />
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-dashed border-white/15 p-4 text-sm text-guild-ash">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/mascot/spider-think.png" alt="" className="h-12 w-12 flex-shrink-0 object-contain" />
            <p>
              Checking a size or stock? Fastest answer is a DM on Instagram during store hours. For order issues,
              include your order number.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
