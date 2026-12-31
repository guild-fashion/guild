import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/PageHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { TOTAL_SHIRTS } from "@/data/drop";
import { drop, dropPath, priceLabel } from "@/lib/catalog";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site } from "@/lib/site";

const crumbs = [{ name: "Home", path: "/" }, { name: "Shop", path: "/shop" }];

export const metadata: Metadata = {
  title: `Shop ${drop.name}, the first of seven shirts`,
  description: `${drop.name} is the first shirt from ${site.name}: boxy, cropped, long-sleeve, gender-neutral. From ${primaryOutlet.label}, delivered across India.`,
  alternates: { canonical: "/shop" },
  openGraph: { title: `Shop | ${site.name}`, url: "/shop", images: [{ url: "/images/sinful-white/og.jpg", width: 1200, height: 630 }] },
};

export default function ShopPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHeader title="Seven shirts. One is out." crumbs={crumbs} />
      <div className="mx-auto grid max-w-7xl gap-4 px-5 pb-24 md:grid-cols-4 md:px-8">
        <Link href={dropPath} className="sw-shopcard group relative flex min-h-[118vw] flex-col justify-end overflow-hidden p-6 md:col-span-2 md:row-span-3 md:min-h-[640px] md:p-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/sinful-white/banyan-m.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={drop.images.front}
            alt={`${drop.name}: cream boxy cropped long-sleeve shirt with a spider on the chest`}
            width={1100}
            height={1079}
            className="absolute left-1/2 top-[44%] w-[82%] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_30px_30px_rgba(0,0,0,.6)] transition duration-700 group-hover:scale-[1.03]"
          />
          <span className="relative text-guild-bone">
            <span className="display block text-4xl md:text-6xl">{drop.name}</span>
            <span className="mt-2 block text-sm font-semibold">{drop.prebookFee === null ? priceLabel : "Pre-book now"}</span>
          </span>
        </Link>
        <div className="grid grid-cols-3 gap-3 md:col-span-2 md:row-span-3 md:grid-cols-2 md:gap-4">
          {Array.from({ length: TOTAL_SHIRTS - 1 }, (_, i) => (
            <div key={i} className="sw-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/sinful-white/veiled.webp" alt="" loading="lazy" />
              <span className="sr-only">Shirt not revealed yet</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
