import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { Prose } from "@/components/site/Prose";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";

export const metadata: Metadata = {
  title: "Size guide — tees, hoodies, shirts & pants (inches)",
  description: "Guild size chart in inches for oversized tees, hoodies, shirts and pants. How to measure, and how oversized fits differ from regular.",
  alternates: { canonical: "/size-guide" },
};

const crumbs = [{ name: "Home", path: "/" }, { name: "Size guide", path: "/size-guide" }];

type Table = { title: string; note: string; cols: string[]; rows: string[][] };

const TABLES: Table[] = [
  {
    title: "Oversized tees & hoodies",
    note: "Garment measurements. Cut roomy; take your usual size for the intended drop.",
    cols: ["Size", "Chest", "Length", "Sleeve"],
    rows: [
      ["S", "36 – 38", "27", "8"],
      ["M", "40 – 42", "28", "8.5"],
      ["L", "44 – 46", "29", "9"],
      ["XL", "48 – 50", "30", "9.5"],
      ["XXL", "52 – 54", "31", "10"],
    ],
  },
  {
    title: "Shirts & overshirts",
    note: "Body measurements this size fits.",
    cols: ["Size", "Chest", "Waist", "Shoulder", "Neck"],
    rows: [
      ["S", "34 – 36", "28 – 30", "17", "14 – 14.5"],
      ["M", "38 – 40", "32 – 34", "18", "15 – 15.5"],
      ["L", "42 – 44", "36 – 38", "19", "16 – 16.5"],
      ["XL", "46 – 48", "40 – 42", "20", "17 – 17.5"],
      ["XXL", "50 – 52", "44 – 46", "21", "18 – 18.5"],
    ],
  },
  {
    title: "Jackets & outerwear",
    note: "Body measurements. Allow room to layer a hoodie underneath.",
    cols: ["Size", "Chest", "Shoulder", "Sleeve"],
    rows: [
      ["S", "38 – 40", "18", "24.5"],
      ["M", "42 – 44", "19", "25"],
      ["L", "46 – 48", "20", "25.5"],
      ["XL", "50 – 52", "21", "26"],
    ],
  },
  {
    title: "Pants, cargos & lowers",
    note: "Waist size as labelled. Inseam is the inside leg.",
    cols: ["Size", "Waist", "Hip", "Inseam"],
    rows: [
      ["28", "28 – 29", "34 – 35", "30"],
      ["30", "30 – 31", "36 – 37", "30"],
      ["32", "32 – 33", "38 – 39", "31"],
      ["34", "34 – 35", "40 – 41", "31"],
      ["36", "36 – 37", "42 – 43", "32"],
      ["38", "38 – 39", "44 – 45", "32"],
    ],
  },
];

export default function SizeGuidePage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHeader
        eyebrow="Fit"
        title="Size guide"
        intro="All measurements in inches. When in doubt between two sizes on an oversized piece, size down for a cleaner fit or stay true for the full drop."
        crumbs={crumbs}
        aside={
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/images/mascot/spider-measure.png" alt="" className="hidden h-32 w-32 object-contain md:block" />
        }
      />
      <div className="mx-auto max-w-5xl px-5 pb-20 md:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          {TABLES.map((t) => (
            <section key={t.title} className="overflow-hidden rounded-2xl border border-white/10 bg-guild-ink">
              <header className="border-b border-white/10 px-5 py-4">
                <h2 className="display text-xl text-guild-bone">{t.title}</h2>
                <p className="mt-1 text-xs text-guild-ash">{t.note}</p>
              </header>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-guild-ash">
                    {t.cols.map((c) => (
                      <th key={c} className="px-5 py-2.5 font-semibold">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {t.rows.map((r) => (
                    <tr key={r[0]} className="text-guild-bone/85">
                      {r.map((cell, i) => (
                        <td key={i} className={i === 0 ? "px-5 py-2.5 font-semibold text-guild-bone" : "px-5 py-2.5 tabular-nums"}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>

        <Prose className="mt-14">
          <h2>How to measure</h2>
          <ul>
            <li><strong>Chest:</strong> around the fullest part, tape level under the arms.</li>
            <li><strong>Waist:</strong> around the natural waistline, where your pants sit.</li>
            <li><strong>Hip:</strong> around the fullest part of the hips.</li>
            <li><strong>Shoulder:</strong> seam to seam across the back.</li>
            <li><strong>Inseam:</strong> crotch to hem on a pair that fits you.</li>
          </ul>
          <p>Still unsure? Message us with your height and weight and we will tell you what to pick. Or come in and try it on.</p>
        </Prose>
      </div>
    </>
  );
}
