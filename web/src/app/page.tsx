import Link from "next/link";
import { Stage } from "@/components/store/Stage";
import { JsonLd } from "@/components/seo/JsonLd";
import { GARMENTS } from "@/data/garments";
import { absoluteUrl, site } from "@/lib/site";

/**
 * Home = the stage. Server component shell; the interactive rail is a client island.
 * Crawlers get a semantic product list + ItemList JSON-LD even though the visual
 * experience is canvas-like.
 */
export default function HomePage() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${site.name} — current collection`,
    itemListElement: GARMENTS.map((g, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: g.name,
        image: absoluteUrl(g.campaignFront),
        description: g.description,
        brand: { "@type": "Brand", name: site.shortName },
        offers: {
          "@type": "Offer",
          priceCurrency: "INR",
          price: g.price,
          availability: "https://schema.org/InStock",
          url: absoluteUrl(`/products/${g.id}`),
        },
      },
    })),
  };

  return (
    <>
      <JsonLd data={itemList} />
      <Stage />
      {/* Crawlable fallback — visually hidden, semantically complete */}
      <section className="sr-only" aria-label="Collection">
        <h1>{site.name} — streetwear and hip-hop fashion in Kinnigoli</h1>
        <p>{site.description}</p>
        <ul>
          {GARMENTS.map((g) => (
            <li key={g.id}>
              <Link href={`/products/${g.id}`}>{g.name}</Link> — {g.category} — ₹{g.price.toLocaleString("en-IN")}. {g.description}
            </li>
          ))}
        </ul>
        <p>
          <Link href="/shop">Shop all</Link> · <Link href="/about">About</Link> · <Link href="/contact">Visit the first outlet in Kinnigoli</Link>
        </p>
      </section>
    </>
  );
}
