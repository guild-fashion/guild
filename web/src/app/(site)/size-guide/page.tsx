import type { Metadata } from "next";
import { HangingSpider } from "@/components/site/HangingSpider";
import { PageHeader } from "@/components/site/PageHeader";
import { Prose } from "@/components/site/Prose";
import { JsonLd } from "@/components/seo/JsonLd";
import { SizeChart } from "@/components/sinful/SizeChart";
import { drop } from "@/lib/catalog";
import { breadcrumbJsonLd } from "@/lib/jsonld";

export const metadata: Metadata = {
  title: "Size guide: Sinful White measurements",
  description: "Chest, shoulder and length of Sinful White in M, L and XL, a boxy, cropped, long-sleeve shirt with dropped shoulders.",
  alternates: { canonical: "/size-guide" },
};

const crumbs = [{ name: "Home", path: "/" }, { name: "Size guide", path: "/size-guide" }];

export default function SizeGuidePage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHeader
        eyebrow="Fit"
        title="Size guide"
        intro="Sinful White is boxy and cropped, with dropped shoulders. These are the measurements of the shirt itself, not of your body."
        crumbs={crumbs}
        aside={
          <HangingSpider className="hidden md:block" />
        }
      />
      <div className="mx-auto max-w-5xl px-5 pb-20 md:px-8">
        <div className="mb-16"><SizeChart guide={false} /></div>
        <Prose>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[20rem] border-collapse text-left tabular-nums">
              <caption className="sr-only">{drop.name} measurements by size, in inches and centimetres</caption>
              <thead>
                <tr className="border-b border-white/25 text-sm">
                  {["Size", "Chest", "Shoulder", "Length"].map((h) => <th key={h} scope="col" className="py-3 pr-4 font-semibold">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {drop.sizes.map((s) => {
                  const m = drop.measurements[s];
                  return (
                    <tr key={s} className="border-b border-white/10">
                      <th scope="row" className="display py-4 pr-4 text-2xl text-guild-bone">{s}</th>
                      {[m.chest, m.shoulder, m.length].map((inches, i) => (
                        <td key={i} className="py-4 pr-4">
                          <span className="block text-guild-bone">{inches} in</span>
                          <span className="block text-xs text-guild-ash">{(inches * 2.54).toFixed(1)} cm</span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p>Chest is all the way round. Laid flat, armpit to armpit, it is half of that: {drop.sizes.map((s) => `${s} ${drop.measurements[s].chest / 2} in`).join(", ")}.</p>

          <h2>Find your size</h2>
          <ul>
            <li>Lay a shirt you like flat and button it up.</li>
            <li><strong>Chest:</strong> armpit to armpit, then double it.</li>
            <li><strong>Shoulder:</strong> seam to seam across the back.</li>
            <li><strong>Length:</strong> from the shoulder beside the collar straight down to the hem.</li>
            <li>Compare with the table. This shirt is meant to be loose, so expect a bigger chest than your usual shirts.</li>
          </ul>
          <p>Still unsure? Message us with your height and weight and we will tell you what to pick.</p>
        </Prose>
      </div>
    </>
  );
}
