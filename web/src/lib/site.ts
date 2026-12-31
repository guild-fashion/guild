/**
 * Single source of truth for business identity + SEO.
 * Keep Name / Address / Phone (NAP) identical to the Google Business Profile.
 * Items marked TODO need confirmation from the owner.
 */
export const site = {
  name: "Guild Fashion Store",
  shortName: "Guild",
  tagline: "Streetwear that hits different",
  description:
    "Guild Fashion Store: gender-neutral streetwear and hip-hop fashion from Kinnigoli, Karnataka. The first of seven shirts, Sinful White, is open for pre-booking, with delivery across India. Or visit our outlet.",
  /**
   * Canonical origin. MUST match the host Vercel actually serves: the apex
   * 308-redirects to www, so canonicals/sitemap/JSON-LD @ids all use www.
   * Pointing these at the apex makes every canonical a redirect hop.
   */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.guildstore.online").replace("//guildstore.online", "//www.guildstore.online"),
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

  email: "info@guildstore.online",
  /**
   * NOTE the digit "1" in "on1ine" — this is the real, active account
   * (verified: GUILD, 8 posts). `guildstore.inn` was dead and
   * `guildstore.online` (with an L) is an empty placeholder. Do not
   * "correct" the spelling.
   */
  instagram: "https://www.instagram.com/guildstore.on1ine",
} as const;

/**
 * Display handle, derived from the URL so the label can never disagree with
 * where the link actually points. Contact/About previously hardcoded
 * "@guild_fashion_store" next to an href for a different account.
 */
export const instagramHandle = `@${site.instagram.replace(/\/$/, "").split("/").pop()}`;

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
