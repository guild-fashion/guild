import type { Metadata } from "next";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { JsonLd } from "@/components/seo/JsonLd";
import { RevealIntro } from "@/components/sinful/RevealIntro";
import { HomeSections } from "@/components/sinful/HomeSections";
import { SevenRail } from "@/components/sinful/SevenRail";
import { drop, dropPath } from "@/lib/catalog";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  openGraph: {
    title: `${drop.name} is out | ${site.name}`,
    description: site.description,
    url: "/",
    images: [{ url: "/images/sinful-white/og.jpg", width: 1200, height: 630, alt: `${drop.name} shirt` }],
  },
  twitter: { card: "summary_large_image", images: ["/images/sinful-white/og.jpg"] },
};

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-guild-black">
      <RevealIntro />
      <Header />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "The seven shirts",
          itemListElement: [{ "@type": "ListItem", position: 1, name: drop.name, url: absoluteUrl(dropPath) }],
        }}
      />
      <main>
        <SevenRail />
        <HomeSections />
      </main>
      <Footer />
    </div>
  );
}
