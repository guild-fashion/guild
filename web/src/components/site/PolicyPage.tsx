import type { ReactNode } from "react";
import { Prose } from "./Prose";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";

export function PolicyPage({
  title,
  slug,
  updated,
  children,
}: {
  title: string;
  slug: string;
  updated: string;
  children: ReactNode;
}) {
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Policies", path: "/policies/shipping" },
    { name: title, path: `/policies/${slug}` },
  ];
  return (
    <article>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-guild-red-glow">Policy</p>
      <h1 className="display mt-2 text-[clamp(1.75rem,9.2vw,2.25rem)] text-guild-bone md:text-5xl">{title}</h1>
      <p className="mt-2 text-xs text-guild-ash">Last updated {updated}</p>
      <Prose className="mt-8">{children}</Prose>
    </article>
  );
}
