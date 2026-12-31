import { drop } from "@/lib/catalog";
import { CLOSE_UPS, CloseUp } from "./closeups";

/** The photo of the shirt, whole and close, under the 3D one. */
export function ShirtPhotos() {
  return (
    <section className="sw-photos" aria-labelledby="photos-title">
      <h2 id="photos-title" className="display sw-h2">The photos<span className="sw-red">.</span></h2>
      <div className="sw-photo-grid">
        <div className="sw-photo-main">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/sinful-white/photo-front.webp"
            srcSet="/images/sinful-white/photo-front-760.webp 760w, /images/sinful-white/photo-front.webp 1240w"
            sizes="(min-width: 1024px) 52rem, 92vw"
            alt={`${drop.name}, the whole front`}
            width={1240}
            height={1216}
            loading="lazy"
          />
        </div>
        {CLOSE_UPS.map((c) => (
          <div key={c.file} className="sw-crop">
            <CloseUp file={c.file} alt={c.alt} sizes="(min-width: 1024px) 26rem, 92vw" />
          </div>
        ))}
      </div>
    </section>
  );
}
