import type { Metadata } from "next";
import { HangingSpider } from "@/components/site/HangingSpider";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { Prose } from "@/components/site/Prose";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site, formatHours, instagramHandle } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Guild — the story behind the streetwear",
  description: `${site.name} is a hip-hop and streetwear fashion brand building one outlet at a time. Gender-neutral fits, in-store styling, and a red-and-black spider you'll get to know.`,
  alternates: { canonical: "/about" },
};

const crumbs = [{ name: "Home", path: "/" }, { name: "About", path: "/about" }];

export default function AboutPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHeader
        eyebrow={`${primaryOutlet.badge} · ${primaryOutlet.label}`}
        title={<>Built on the street.<br />Made for the outcast.</>}
        crumbs={crumbs}
      />

      {/* No picture of the store until there is a real photo of it. */}
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex items-end justify-between gap-4 border-b border-white/10 pb-6 md:pb-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-guild-red-glow">Est. Kinnigoli</p>
            <p className="display mt-1 text-3xl text-guild-bone md:text-5xl">Outlet 01</p>
          </div>
          <HangingSpider className="self-start" />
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
            Now we make our own. Seven shirts, released one at a time. Sinful White is the first. It is gender-neutral by
            design: if it fits and you like it, it is yours.
          </p>

          <h2>The spider</h2>
          <p>
            You will see a spider around here. That is us. Spiders build, they wait for the right
            moment, and they are a little misunderstood — which felt right for a store doing streetwear in a small town.
            On Sinful White it hangs from a thread on the chest.
          </p>

          <h2>First outlet, not the only one</h2>
          <p>
            Kinnigoli is where we started. It will not be where we stop. We are building Guild one outlet at a time, and
            until then we send our own shirts anywhere in India our couriers reach.
          </p>

          <h2>What you get</h2>
          <ul>
            <li><strong>Try it on.</strong> Come to the store, put it on, and hear the truth about it.</li>
            <li><strong>Pre-shipment proof.</strong> Online orders are photographed before they are sealed; we send you the photos.</li>
            <li><strong>7-day exchanges.</strong> Wrong size happens. Swap it.</li>
            <li><strong>India-wide delivery.</strong> Tracked courier, about 2–7 business days once it is sent.</li>
          </ul>

          <p className="!text-xs">
            Launch film and 3D shirt: street from{" "}
            <a href="https://sketchfab.com/3d-models/abandoned-horror-city-night-street-for-game-d5531eaf5759476db548fd44daa1022a" target="_blank" rel="noopener">Abandoned Horror City</a>{" "}
            by PolyNeast, shirt built on{" "}
            <a href="https://sketchfab.com/3d-models/mens-caro-flannel-shirt-0af9b1465e8e46fa92e93f8bcad0a705" target="_blank" rel="noopener">Men&apos;s caro flannel shirt</a>{" "}
            by funlab117. Both <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>, changed by Guild.
          </p>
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
            <p className="mt-1">Location to be announced. Follow <a href={site.instagram} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-guild-red-glow">{instagramHandle}</a> to find out first.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
