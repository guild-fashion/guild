/**
 * THE ONLY FILE TO EDIT FOR THE DROP.
 *
 * Seven shirts, one revealed. Everything the store says about Sinful White
 * (price, sizes, how to order) comes from here. A value that is not decided
 * yet stays null/empty and the site says so honestly; it never shows a guess.
 */
export interface Drop {
  slug: string;
  name: string;
  number: number;
  colorName: string;
  /** Selling price in rupees, GST included. null = "price announced at launch". */
  price: number | null;
  /** Only set when there is a real, higher MRP. null = no strike-through. */
  mrp: number | null;
  /**
   * Booking fee in rupees while the shirt is pre-book only. null = pre-booking
   * is over and the bag comes back. The rest of the price is
   * paid later. Keep PRICE, FEE, DELIVERY and SIZES in backend/store/prebooking.py in step: that is what is charged.
   */
  prebookFee: number | null;
  /** Flat delivery charge in rupees for all of India, paid with the rest of the price. */
  deliveryFee: number;
  /** e.g. ["S","M","L","XL"]. Empty = sizes not announced yet. */
  sizes: string[];
  /** The shirt itself, in inches, from the Guild size chart. Chest is all the way round. */
  measurements: Record<string, { chest: number; shoulder: number; length: number }>;
  /**
   * Sizes to close by hand, e.g. ["M"]. Normally leave it empty: the server counts
   * paid bookings and the site shows sold out from its answer. The limit is STOCK
   * in backend/store/prebooking.py. This only changes what the site shows.
   */
  soldOut: string[];
  /**
   * WhatsApp number that a person reads, digits only with country code
   * (e.g. "919876543210"). Empty = orders go to Instagram DM instead.
   */
  orderWhatsapp: string;
  tagline: string;
  description: string;
  /** Only what can be seen on the real shirt. Add fabric/weight once confirmed. */
  details: string[];
  images: { front: string; frontSmall: string; share: string };
}

export const TOTAL_SHIRTS = 7;

export const SINFUL_WHITE: Drop = {
  slug: "sinful-white",
  name: "Sinful White",
  number: 1,
  colorName: "Cream",
  price: 1499,
  mrp: null,
  prebookFee: 500,
  deliveryFee: 99,
  sizes: ["M", "L", "XL"],
  measurements: {
    M: { chest: 48, shoulder: 20.5, length: 27 },
    L: { chest: 50, shoulder: 21, length: 27.5 },
    XL: { chest: 52, shoulder: 21.5, length: 28 },
  },
  soldOut: [],
  orderWhatsapp: "",
  tagline: "It left the house white.",
  description:
    "The first of seven. A boxy, cropped, long-sleeve shirt with dropped shoulders, in the cream it came home in. The Guild spider hangs on the chest.",
  details: [
    "Boxy, cropped cut",
    "Dropped shoulders, long sleeves",
    "Full button front, buttoned cuffs",
    "Spider on a thread, left chest",
    "No pocket. Worn untucked",
  ],
  images: {
    front: "/images/sinful-white/shirt-front.webp",
    frontSmall: "/images/sinful-white/shirt-front-560.webp",
    share: "/images/sinful-white/shirt-front.jpg",
  },
};

/** True once there is enough to put the shirt in a bag. */
export const canBag = (d: Drop = SINFUL_WHITE) => d.prebookFee === null && d.price !== null && d.sizes.length > 0;

/**
 * The shirt reveal that plays before the home page. It switches itself on and
 * off by these times (India time) and plays once per visit. To see it on any
 * other day, open /?reveal=1.
 */
export const REVEAL = {
  from: "2027-01-01T00:00:00+05:30",
  until: "2027-01-02T00:00:00+05:30",
};
