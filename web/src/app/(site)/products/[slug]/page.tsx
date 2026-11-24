import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getCatalog, getItemBySlug, getPairings, toGarment, type CatalogItem } from "@/lib/catalog";
import { formatINR } from "@/lib/api";
import { absoluteUrl, primaryOutlet, site } from "@/lib/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { ProductGallery } from "@/components/site/ProductGallery";
import { ProductPurchase } from "@/components/site/ProductPurchase";
import { ProductCard } from "@/components/site/ProductCard";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { items } = await getCatalog();
  return items.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) return {};
  const title = `${item.name} — ${item.category.name}`;
  const description = `${item.name} from ${site.name}, ${primaryOutlet.label}. ${item.description.slice(0, 140)}${item.description.length > 140 ? "…" : ""} ${formatINR(item.price)}. Shop online or try in-store.`;
  return {
    title,
    description,
    alternates: { canonical: `/products/${item.slug}` },
    openGraph: {
      title: `${item.name} | ${site.name}`,
      description,
      type: "website",
      url: `/products/${item.slug}`,
      images: [{ url: item.image, alt: item.name }],
    },
    twitter: { card: "summary_large_image", images: [item.image] },
  };
}

function productJsonLd(item: CatalogItem) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.name,
    description: item.description,
    image: item.gallery.map((g) => (g.src.startsWith("http") ? g.src : absoluteUrl(g.src))),
    sku: item.id,
    category: item.category.name,
    brand: { "@type": "Brand", name: site.shortName },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/products/${item.slug}`),
      priceCurrency: "INR",
      price: item.price,
      availability: item.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": absoluteUrl(`/#outlet-${primaryOutlet.id}`) },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IN",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
      },
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) notFound();
  // Canonicalise: /products/12 or /products/12-old-name -> /products/12-current-name
  if (item.slug !== slug) permanentRedirect(`/products/${item.slug}`);

  const pairings = await getPairings(item, 3);
  const garment = toGarment(item);
  const suggestionGarments = pairings.map(toGarment);
  const off = item.mrp > item.price ? Math.round((1 - item.price / item.mrp) * 100) : 0;

  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    { name: item.category.name, path: `/shop/${item.category.slug}` },
    { name: item.name, path: `/products/${item.slug}` },
  ];

  return (
    <>
      <JsonLd data={[productJsonLd(item), breadcrumbJsonLd(crumbs)]} />

      <article className="mx-auto max-w-7xl px-5 pb-20 pt-8 md:px-8 md:pt-12">
        <nav aria-label="Breadcrumb" className="mb-6 text-[11px] uppercase tracking-[0.2em] text-guild-ash">
          <ol className="flex flex-wrap items-center gap-2">
            {crumbs.slice(0, -1).map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden className="text-white/25">/</span>}
                <Link href={c.path} className="hover:text-guild-bone">{c.name}</Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <ProductGallery name={item.name} gallery={item.gallery} />

          <div className="lg:sticky lg:top-24 lg:self-start">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-guild-red-glow">{item.category.name}</p>
            <h1 className="display mt-2 text-[clamp(2rem,5vw,3.25rem)] text-guild-bone">{item.name}</h1>

            <p className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-semibold tabular-nums text-guild-bone">{formatINR(item.price)}</span>
              {off > 0 && (
                <>
                  <span className="text-sm tabular-nums text-guild-ash line-through">{formatINR(item.mrp)}</span>
                  <span className="rounded-full bg-guild-red/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-guild-red-glow">
                    Save {off}%
                  </span>
                </>
              )}
            </p>
            <p className="mt-1 text-xs text-guild-ash">Inclusive of GST. Free shipping on orders over ₹1,999.</p>

            <p className="mt-6 text-sm leading-relaxed text-guild-bone/85">{item.description}</p>

            <div className="mt-8">
              <ProductPurchase item={item} garment={garment} suggestions={suggestionGarments} />
            </div>

            {(item.details.length > 0 || item.fit) && (
              <section className="mt-10 border-t border-white/10 pt-6">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-guild-ash">Details & fit</h2>
                <ul className="mt-3 space-y-1.5 text-sm text-guild-bone/80">
                  {item.details.map((d) => (
                    <li key={d} className="flex gap-2">
                      <span className="text-guild-red">•</span>
                      <span>{d}</span>
                    </li>
                  ))}
                  {item.fit && (
                    <li className="flex gap-2 border-t border-white/10 pt-1.5 text-guild-ash">
                      <span className="text-guild-red">•</span>
                      <span>Fit: {item.fit}</span>
                    </li>
                  )}
                </ul>
              </section>
            )}

            <section className="mt-8 grid grid-cols-2 gap-3 text-xs text-guild-ash">
              <div className="rounded-xl border border-white/10 p-3">
                <p className="font-semibold text-guild-bone">Try before you buy</p>
                <p className="mt-1">In-store at {primaryOutlet.label}, open daily.</p>
              </div>
              <div className="rounded-xl border border-white/10 p-3">
                <p className="font-semibold text-guild-bone">7-day exchanges</p>
                <p className="mt-1">Wrong size? Swap it, no fuss.</p>
              </div>
            </section>
          </div>
        </div>

        {pairings.length > 0 && (
          <section className="mt-20">
            <div className="mb-6 flex items-end justify-between">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/mascot/spider-point.png" alt="" className="h-14 w-14 object-contain" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-guild-red-glow">The spider says</p>
                  <h2 className="display text-3xl text-guild-bone">Pairs well with</h2>
                </div>
              </div>
              <Link href="/shop" className="hidden text-xs uppercase tracking-widest text-guild-ash underline underline-offset-4 hover:text-guild-bone md:block">
                See everything
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
              {pairings.map((p) => (
                <ProductCard key={p.id} item={p} />
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
