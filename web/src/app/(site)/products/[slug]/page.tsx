import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { OrderPanel } from "@/components/sinful/OrderPanel";
import { ProductStage } from "@/components/sinful/ProductStage";
import { ShirtPhotos } from "@/components/sinful/ShirtPhotos";
import { SizeChart } from "@/components/sinful/SizeChart";
import { WorldTheme } from "@/components/sinful/WorldTheme";
import { drop, dropPath } from "@/lib/catalog";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { absoluteUrl, primaryOutlet, site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => [{ slug: drop.slug }];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if ((await params).slug !== drop.slug) return {};
  const images = [{ url: "/images/sinful-white/og.jpg", width: 1200, height: 630, alt: `${drop.name} shirt` }];
  return {
    title: `${drop.name} shirt`,
    description: `${drop.description} From ${site.name}, ${primaryOutlet.label}.`,
    alternates: { canonical: dropPath },
    openGraph: { title: `${drop.name} | ${site.name}`, description: drop.description, type: "website", url: dropPath, images },
    twitter: { card: "summary_large_image", images: ["/images/sinful-white/og.jpg"] },
  };
}

function productJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: drop.name,
    description: drop.description,
    image: [absoluteUrl(drop.images.share)],
    sku: drop.slug,
    color: drop.colorName,
    category: "Shirts",
    brand: { "@type": "Brand", name: site.shortName },
    // Search engines only get a price that the page itself shows, so none during pre-booking.
    ...(drop.price !== null && drop.prebookFee === null && {
      offers: {
        "@type": "Offer",
        url: absoluteUrl(dropPath),
        priceCurrency: "INR",
        price: drop.price,
        availability: `https://schema.org/${!drop.sizes.some((s) => !drop.soldOut.includes(s)) ? "OutOfStock" : "InStock"}`,
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@id": absoluteUrl(`/#outlet-${primaryOutlet.id}`) },
      },
    }),
  };
}

export default async function ProductPage({ params }: Props) {
  if ((await params).slug !== drop.slug) notFound();
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    { name: drop.name, path: dropPath },
  ];
  return (
    <>
      <WorldTheme />
      <JsonLd data={[productJsonLd(), breadcrumbJsonLd(crumbs)]} />
      <article className="mx-auto grid max-w-7xl gap-8 px-5 pb-24 pt-6 md:px-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14 lg:pt-10">
        <ProductStage />
        <div className="lg:self-center">
          <h1 className="display text-[clamp(3rem,7vw,5.5rem)]">{drop.name}</h1>
          <p className="mt-5 max-w-md leading-relaxed opacity-85">{drop.description}</p>
          <div id="order" className="mt-7 max-w-md scroll-mt-24">
            <OrderPanel />
          </div>
          <ul className="mt-9 max-w-md divide-y divide-current/15 border-y border-current/15 text-sm">
            {drop.details.map((d) => (
              <li key={d} className="py-3">{d}</li>
            ))}
          </ul>
        </div>
      </article>
      <ShirtPhotos />
      <section id="sizes" className="sw-sizes" aria-labelledby="sizes-title">
        <h2 id="sizes-title" className="display sw-h2">Find your size<span className="sw-red">.</span></h2>
        <SizeChart />
      </section>
    </>
  );
}
