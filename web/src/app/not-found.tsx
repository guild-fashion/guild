import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-guild-black px-6 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" src="/images/ui/404-web.webp" alt="" className="w-full max-w-xl object-contain" />
      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-guild-red-glow">404</p>
      <h1 className="display mt-2 text-5xl text-guild-bone">Nothing on this hanger</h1>
      <p className="mt-4 max-w-sm text-sm text-guild-ash">The page moved, sold out, or never existed. The rail is this way.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="rounded-xl bg-guild-red px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-guild-red-deep">
          Home
        </Link>
        <Link href="/shop" className="rounded-xl border border-white/15 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-guild-bone hover:border-white/40">
          Shop
        </Link>
      </div>
    </main>
  );
}
