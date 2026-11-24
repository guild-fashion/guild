/**
 * Single source of truth for business identity + SEO.
 * Keep Name / Address / Phone (NAP) identical to the Google Business Profile.
 * Items marked TODO need confirmation from the owner.
 */
export const site = {
  name: "Guild Fashion Store",
  shortName: "Guild",
  tagline: "Hip-hop & streetwear fashion in Kinnigoli",
  description:
    "Guild Fashion Store is Kinnigoli's home for hip-hop and streetwear fashion: oversized shirts, heavyweight graphic tees, cargo and chino pants, track lowers and shorts. Gender-neutral fits. Visit us in Kinnigoli near Mangalore or shop online with delivery across India.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://guildfashionstore.in", // TODO confirm domain
  locale: "en_IN",
  currency: "INR",

  /**
   * Physical outlets. Kinnigoli is the first; the shape is an array so the
   * site, JSON-LD, footer and GBP copy all scale when outlet #2 opens.
   */
  outlets: [
    {
      id: "kinnigoli",
      label: "Kinnigoli",
      /** Marketing label — "First Outlet" implies more are coming. */
      badge: "First Outlet",
      isPrimary: true,
      address: {
        street: "1st Floor, Star Plaza Building, Opp. Sarvajanika Ganapathi Katte",
        locality: "Kinnigoli",
        region: "Karnataka",
        postalCode: "574150",
        country: "IN",
      },
      geo: {
        // TODO replace with exact coordinates from Google Maps pin
        latitude: 13.0653,
        longitude: 74.8464,
      },
      phone: process.env.NEXT_PUBLIC_STORE_PHONE ?? "", // TODO E.164 e.g. +919876543210
      hours: {
        days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "09:30",
        closes: "20:30",
      },
      mapsUrl: "https://maps.google.com/?q=Guild+Fashion+Store+Kinnigoli", // TODO replace with GBP share link
      nearbyAreas: ["Mangalore", "Mulki", "Surathkal", "Moodbidri", "Kateel", "Bajpe"],
    },
  ],

  email: "fashionstoreguild@gmail.com",
  instagram: "https://www.instagram.com/guild_fashion_store",
} as const;

export type Outlet = (typeof site.outlets)[number];

/** The flagship / default outlet (used wherever a single address is needed). */
export const primaryOutlet: Outlet = site.outlets.find((o) => o.isPrimary) ?? site.outlets[0];

export const formatHours = (o: Outlet = primaryOutlet) => {
  const to12 = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    return `${((h + 11) % 12) + 1}${m ? ":" + String(m).padStart(2, "0") : ""} ${suffix}`;
  };
  return `${to12(o.hours.opens)} – ${to12(o.hours.closes)}`;
};

export const absoluteUrl = (path = "/") => new URL(path, site.url).toString();
