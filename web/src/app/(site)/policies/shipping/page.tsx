import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/PolicyPage";
import { primaryOutlet, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shipping policy",
  description: `How ${site.name} ships across India: processing times, courier delivery windows, charges, tracking and pre-shipment proof.`,
  alternates: { canonical: "/policies/shipping" },
};

export default function ShippingPolicy() {
  return (
    <PolicyPage title="Shipping" slug="shipping" updated="November 2026">
      <h2>Where we ship</h2>
      <p>Everywhere in India that our courier partners serve. We do not ship internationally yet.</p>

      <h2>Processing time</h2>
      <p>
        Orders are packed and handed to the courier within <strong>1–3 business days</strong>. We do not dispatch on Sundays
        or national holidays. During festival periods allow one extra day.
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
        <li><strong>Free shipping</strong> on orders of ₹1,999 and above.</li>
        <li>Below ₹1,999, shipping is calculated at checkout from parcel weight and your pincode.</li>
      </ul>

      <h2>Tracking</h2>
      <p>
        You receive a tracking number by SMS and email once the parcel is dispatched. Live status is also on your
        Order History page.
      </p>

      <h2>Pre-shipment proof</h2>
      <p>
        We photograph the exact items in your order before sealing the parcel. Those photos appear on your order page so
        you can see what left the store and in what condition.
      </p>

      <h2>Failed delivery</h2>
      <p>
        Couriers attempt delivery up to three times. If the parcel returns to us because of an incorrect address or
        repeated non-availability, we will contact you to re-ship; a second shipping charge may apply.
      </p>

      <h2>Store pickup</h2>
      <p>
        Prefer to collect? Choose pickup at checkout and we will hold your order at our {primaryOutlet.label} outlet for
        7 days.
      </p>

      <h2>Questions</h2>
      <p>Email <a href={`mailto:${site.email}`}>{site.email}</a> with your order number.</p>
    </PolicyPage>
  );
}
