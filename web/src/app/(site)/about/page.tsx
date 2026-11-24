import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { Prose } from "@/components/site/Prose";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site, formatHours } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Guild — streetwear from Kinnigoli, first outlet",
  description: `${site.name} is a hip-hop and streetwear fashion store that opened its first outlet in ${primaryOutlet.label}, near Mangalore. Gender-neutral fits, in-store styling, and a red-and-black spider you'll get to know.`,
  alternates: { canonical: "/about" },
};

const crumbs = [{ name: "Home", path: "/" }, { name: "About", path: "/about" }];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHeader
        eyebrow={`${primaryOutlet.badge} · ${primaryOutlet.label}`}
        title={<>Built on the street.<br />Dressed for everyone.</>}
        crumbs={crumbs}
      />

      {/* Hero image band — placeholder until batch 02 lands */}
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div
          className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-white/10 bg-guild-ink md:aspect-[21/9]"
          // Storefront render from batch 02; the reference studio shows until it lands.
          style={{
            backgroundImage: "url(/images/about/storefront-hero.jpg), url(/images/garments/stage-bg.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,11,11,0)_40%,rgba(11,11,11,.85))]" />
          <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-4 md:bottom-10 md:left-10 md:right-10">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-guild-red-glow">Est. Kinnigoli</p>
              <p className="display mt-1 text-3xl text-guild-bone md:text-5xl">Outlet 01</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/mascot/spider-wave.png" alt="" className="h-20 w-20 object-contain md:h-28 md:w-28" />
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-14 md:grid-cols-[1fr_340px] md:px-8 md:py-20">
        <Prose>
          <h2>Why Guild</h2>
          <p>
            Guild started with a simple frustration: finding real streetwear in and around Mangalore meant a long trip or a
            long wait for a courier. So we opened a store where you could actually touch the fabric, try the oversized
            fit, and walk out wearing it. That store is our first outlet, on the first floor of Star Plaza in {primaryOutlet.label}.
          </p>
          <p>
            We stock what we would wear ourselves: heavyweight tees, oversized hoodies, overshirts, cargos, track lowers
            and the pieces that pull a fit together. Most of it is gender-neutral by design. If it fits and you like it,
            it is yours.
          </p>

          <h2>The spider</h2>
          <p>
            You will see a red-and-black spider around here. That is our mascot. Spiders build, they wait for the right
            moment, and they are a little misunderstood — which felt right for a store doing streetwear in a small town.
            Online, the spider is the one who tells you when a shirt deserves the right pants.
          </p>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/about/interior-rack.jpg"
            alt="Inside the Guild Kinnigoli outlet: a rail of oversized tees, hoodies and overshirts under warm track lighting"
            className="mt-10 w-full rounded-2xl border border-white/10"
            loading="lazy"
          />

          <h2>First outlet, not the only one</h2>
          <p>
            Kinnigoli is where we started. It will not be where we stop. We are building Guild one outlet at a time, and
            the online store means you can shop the rail from anywhere in India in the meantime.
          </p>

          <h2>What you get</h2>
          <ul>
            <li><strong>Try it on.</strong> Every size on the rack, a mirror, and someone who will tell you the truth.</li>
            <li><strong>Pre-shipment proof.</strong> Online orders are photographed before they are sealed; the photos sit in your order page.</li>
            <li><strong>7-day exchanges.</strong> Wrong size happens. Swap it.</li>
            <li><strong>India-wide delivery.</strong> Tracked courier, 3–7 business days.</li>
          </ul>
        </Prose>

        <aside className="space-y-4 md:sticky md:top-24 md:self-start">
          <div className="rounded-2xl border border-white/10 bg-guild-ink p-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-guild-red-glow">{primaryOutlet.badge}</p>
            <p className="mt-2 font-semibold text-guild-bone">{site.name} — {primaryOutlet.label}</p>
            <p className="mt-1 text-sm text-guild-ash">{primaryOutlet.address.street}</p>
            <p className="text-sm text-guild-ash">
              {primaryOutlet.address.locality}, {primaryOutlet.address.region} {primaryOutlet.address.postalCode}
            </p>
            <p className="mt-3 text-sm text-guild-bone">Open daily · {formatHours()}</p>
            <div className="mt-5 flex flex-col gap-2">
              <a
                href={primaryOutlet.mapsUrl}
                target="_blank"
                rel="noopener"
                className="rounded-xl bg-guild-red px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-guild-red-deep"
              >
                Get directions
              </a>
              <Link
                href="/contact"
                className="rounded-xl border border-white/15 px-4 py-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-guild-bone hover:border-white/40"
              >
                Contact us
              </Link>
            </div>
          </div>
          <div className="rounded-2xl border border-dashed border-white/15 p-6 text-sm text-guild-ash">
            <p className="font-semibold text-guild-bone">Outlet 02</p>
            <p className="mt-1">Location to be announced. Follow <a href={site.instagram} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-guild-red-glow">@guild_fashion_store</a> to find out first.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
