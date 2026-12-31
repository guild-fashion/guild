import clsx from "clsx";

/** The spider from the shirt, on its thread. Decoration only. */
export function HangingSpider({ className }: { className?: string }) {
  return <span aria-hidden className={clsx("hanging-spider", className)} />;
}
