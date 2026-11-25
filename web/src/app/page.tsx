import Link from "next/link";
import { HomeV2 } from "@/components/store/HomeV2";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { JsonLd } from "@/components/seo/JsonLd";
import { RAIL_GARMENTS } from "@/data/nike";
import { absoluteUrl, site } from "@/lib/site";

/**
 * dev2 home. Header/Footer like the rest of the site; the sections between
 * are the Nikey reference rebuilt on a black stage with Guild red.
 */
export default function HomePage() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${site.name} — current collection`,
    itemListElement: RAIL_GARMENTS.map((g, i) => ({
      "@type": "ListItem", position: i + 1,
      item: { "@type": "Product", name: g.name, brand: { "@type": "Brand", name: site.shortName }, offers: { "@type": "Offer", priceCurrency: "INR", price: g.price, availability: "https://schema.org/InStock", url: absoluteUrl(g.url) } },
    })),
  };

  return (
    <div className="flex min-h-dvh flex-col bg-guild-black">
      <Header />
      <JsonLd data={itemList} />
      <HomeV2 />
      <Footer />
      <section className="sr-only" aria-label="Collection">
        <h1>{site.name} — streetwear and hip-hop fashion</h1>
        <p>{site.description}</p>
        <ul>{RAIL_GARMENTS.map((g) => <li key={g.id}><Link href={g.url}>{g.name}</Link> — ₹{g.price.toLocaleString("en-IN")}</li>)}</ul>
      </section>
    </div>
  );
}
