import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/PolicyPage";
import { drop } from "@/lib/catalog";
import { instagramHandle, primaryOutlet, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shipping policy",
  description: `How ${site.name} ships across India: pre-booked shirts, packing and delivery times, charges, tracking and pre-shipment proof.`,
  alternates: { canonical: "/policies/shipping" },
};

export default function ShippingPolicy() {
  return (
    <PolicyPage title="Shipping" slug="shipping" updated="December 2026">
      <h2>Where we ship</h2>
      <p>Everywhere in India that our courier partners serve. We do not ship internationally yet.</p>

      <h2>Pre-booked shirts</h2>
      <p>
        <strong>There is no ready date yet</strong>, and we will not guess one. When your shirt is ready we email you a link
        to pay the rest and give your delivery address. The times below start once that payment reaches us.
      </p>

      <h2>Packing time</h2>
      <p>
        Once an order is in stock and paid in full, we pack it and hand it to the courier within{" "}
        <strong>1–3 business days</strong>. We do not dispatch on Sundays or national holidays. During festival periods allow
        one extra day.
      </p>

      <h2>Delivery time</h2>
      <ul>
        <li>Karnataka and neighbouring states: 2–4 business days after dispatch.</li>
        <li>Metro cities: 3–5 business days.</li>
        <li>Rest of India and remote pincodes: 5–7 business days.</li>
      </ul>
      <p>These are courier estimates, not guarantees. Weather, strikes and local restrictions can add time.</p>

      <h2>Charges</h2>
      <ul>
        <li><strong>₹{drop.deliveryFee} per order</strong>, the same everywhere in India our couriers serve.</li>
        <li>Free on orders of ₹1,999 and above. Each pre-booked shirt is its own order, so ₹{drop.deliveryFee} applies to each.</li>
        <li>For a pre-booking, you pay delivery with the second payment, when the shirt is ready.</li>
      </ul>

      <h2>Tracking</h2>
      <p>
        We send you a tracking number once the parcel is dispatched.
      </p>

      <h2>Pre-shipment proof</h2>
      <p>
        We photograph the exact items in your order before sealing the parcel. We send you the photos so you can see what left the store and in what condition.
      </p>

      <h2>Failed delivery</h2>
      <p>
        Couriers attempt delivery up to three times. If the parcel returns to us because of an incorrect address or
        repeated non-availability, we will contact you to re-ship; a second shipping charge may apply.
      </p>

      <h2>Store pickup</h2>
      <p>
        Prefer to collect? Tell us when you order and we will hold your order at our {primaryOutlet.label} outlet for
        7 days.
      </p>

      <h2>Questions</h2>
      <p>Message <a href={site.instagram} target="_blank" rel="noopener">{instagramHandle}</a> on Instagram with your booking number, or email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </PolicyPage>
  );
}
