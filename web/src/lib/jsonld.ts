import { absoluteUrl, primaryOutlet, site, type Outlet } from "./site";

/**
 * Structured data builders. Rendered via <JsonLd /> component.
 * Validate at https://search.google.com/test/rich-results
 */

function outletJsonLd(o: Outlet, { asMain }: { asMain: boolean }) {
  return {
    "@type": "ClothingStore",
    "@id": absoluteUrl(`/#outlet-${o.id}`),
    name: asMain ? site.name : `${site.name} — ${o.label}`,
    ...(asMain
      ? {
          /**
           * `alternateName` + `sameAs` are the disambiguation signals: several
           * unrelated brands use "Guild", so the entity needs its own verified
           * profiles tied to this name before it can own the query.
           */
          alternateName: ["Guild Store", "Guild Streetwear", "Guild Kinnigoli"],
          // About the shop, not the drop: this is also on the page shown before launch.
          description: `${site.name}: gender-neutral streetwear and hip-hop fashion from ${o.address.locality}, ${o.address.region}.`,
          url: site.url,
          image: absoluteUrl("/images/brand/og-default.jpg"),
          logo: absoluteUrl("/images/brand/logo-square.png"),
          email: site.email,
          sameAs: [site.instagram],
          slogan: site.tagline,
          knowsLanguage: ["en-IN", "kn-IN"],
        }
      : { parentOrganization: { "@id": absoluteUrl("/#outlet-" + primaryOutlet.id) } }),
    telephone: o.phone || undefined,
    priceRange: "₹₹",
    currenciesAccepted: "INR",
    paymentAccepted: "Cash, Credit Card, Debit Card, UPI",
    hasMap: o.mapsUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: o.address.street,
      addressLocality: o.address.locality,
      addressRegion: o.address.region,
      postalCode: o.address.postalCode,
      addressCountry: o.address.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: o.geo.latitude,
      longitude: o.geo.longitude,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: o.hours.days,
        opens: o.hours.opens,
        closes: o.hours.closes,
      },
    ],
    areaServed: [o.address.locality, ...o.nearbyAreas].map((name) => ({ "@type": "City", name })),
  };
}

/** One ClothingStore node per outlet; the primary carries the brand-level fields. */
export function clothingStoreJsonLd() {
  return site.outlets.map((o) => ({
    "@context": "https://schema.org",
    ...outletJsonLd(o, { asMain: o.isPrimary }),
  }));
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: site.url,
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
