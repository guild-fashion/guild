import Link from "next/link";
import type { ReactNode } from "react";

interface Crumb {
  name: string;
  path: string;
}

export function PageHeader({
  eyebrow,
  title,
  intro,
  crumbs,
  aside,
}: {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  crumbs?: Crumb[];
  aside?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-8 pt-10 md:px-8 md:pt-14">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-5 text-[11px] uppercase tracking-[0.2em] text-guild-ash">
          <ol className="flex flex-wrap items-center gap-2">
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden className="text-white/25">/</span>}
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="text-guild-bone/70">{c.name}</span>
                ) : (
                  <Link href={c.path} className="hover:text-guild-bone">{c.name}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          {eyebrow && (
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-guild-red-glow">{eyebrow}</p>
          )}
          <h1 className="display text-[clamp(2.4rem,7vw,4.5rem)] text-guild-bone">{title}</h1>
          {intro && <p className="mt-4 max-w-2xl text-sm leading-relaxed text-guild-ash md:text-base">{intro}</p>}
        </div>
        {aside}
      </div>
    </div>
  );
}
