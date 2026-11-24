import type { ReactNode } from "react";
import clsx from "clsx";

/** Long-form text container for policy / about pages. */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={clsx(
        "max-w-3xl text-[15px] leading-relaxed text-guild-bone/85",
        "[&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:uppercase [&_h2]:leading-none [&_h2]:tracking-tight [&_h2]:text-guild-bone",
        "[&_h3]:mt-6 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:uppercase [&_h3]:tracking-wider [&_h3]:text-guild-red-glow",
        "[&_p]:mt-3 [&_ul]:mt-3 [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_li]:list-disc [&_li]:marker:text-guild-red",
        "[&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-guild-red-glow",
        "[&_strong]:text-guild-bone",
        className,
      )}
    >
      {children}
    </div>
  );
}
