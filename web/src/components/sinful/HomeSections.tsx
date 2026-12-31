import Link from "next/link";
import { HangingSpider } from "@/components/site/HangingSpider";
import { drop, dropPath } from "@/lib/catalog";
import { CLOSE_UPS, CloseUp } from "./closeups";
import { SizeChart } from "./SizeChart";

/** What you scroll into once the shirt's story is over. */
export function HomeSections() {
  return (
    <>
      <section className="sw-close" aria-labelledby="close-title">
        <h2 id="close-title" className="display sw-h2">Look closer<span className="sw-red">.</span></h2>
        {CLOSE_UPS.map((c) => (
          <div key={c.file} className="sw-close-row">
            <div className="sw-crop">
              <CloseUp file={c.file} alt={c.alt} sizes="(min-width: 768px) 46rem, 92vw" />
            </div>
            <div className="sw-close-text">
              <h3 className="display">{c.title}</h3>
              <p>{c.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section id="sizes" className="sw-sizes" aria-labelledby="sizes-title">
        <h2 id="sizes-title" className="display sw-h2">Find your size<span className="sw-red">.</span></h2>
        <SizeChart />
      </section>

      {drop.prebookFee !== null && (
        <section className="sw-band" aria-labelledby="band-title">
          <HangingSpider className="sw-band-spider" />
          <h2 id="band-title" className="display">Pre-book yours.</h2>
          <p>Get on the list for {drop.name} in your size.</p>
          <div className="sw-band-links">
            <Link href="/checkout" className="sw-cta sw-cta-black">Pre-book {drop.name}</Link>
            <Link href={dropPath}>See the shirt</Link>
          </div>
        </section>
      )}
    </>
  );
}
