import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/PolicyPage";
import { instagramHandle, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Returns & exchanges policy",
  description: `${site.name} 7-day return and size-exchange policy: what qualifies, how to request a return, refund timelines, and when the booking fee is refunded.`,
  alternates: { canonical: "/policies/returns" },
};

export default function ReturnsPolicy() {
  return (
    <PolicyPage title="Returns & exchanges" slug="returns" updated="December 2026">
      <h2>The short version</h2>
      <p>
        <strong>7 days</strong> from delivery to request a return or size exchange on unworn, unwashed items with the
        original tags attached. We arrange the pickup. Refunds go back to your original payment method.
      </p>

      <h2>The booking fee</h2>
      <ul>
        <li><strong>You cancel before the shirt is sent:</strong> the booking fee is not refunded. If you have already paid the rest, we send the rest back.</li>
        <li><strong>We cancel, sell more shirts than we have, or cannot deliver:</strong> you get back everything you paid, booking fee included.</li>
        <li><strong>You return a delivered shirt within the 7 days:</strong> you get back the full price of the shirt, booking fee included.</li>
      </ul>

      <h2>What qualifies</h2>
      <ul>
        <li>Item is unused, unwashed and undamaged.</li>
        <li>Original tags and packaging are intact.</li>
        <li>Request raised within 7 days of the delivery date shown in tracking.</li>
      </ul>

      <h2>What does not qualify</h2>
      <ul>
        <li>Innerwear and socks (hygiene).</li>
        <li>Custom or altered pieces.</li>
        <li>Items marked final sale or clearance.</li>
        <li>Items showing wear, wash, perfume, pet hair or smoke.</li>
      </ul>
      <p>Damaged or incorrect items are always accepted regardless of category. Tell us within 48 hours of delivery with a photo.</p>

      <h2>How to request</h2>
      <ul>
        <li>Message us with your booking number, or your name, the order date and the item.</li>
        <li>Say whether you want a <strong>return</strong> or an <strong>exchange</strong> (and the new size).</li>
        <li>Add a photo if something is wrong with it.</li>
        <li>We schedule a reverse pickup, usually within 2–4 business days.</li>
      </ul>

      <h2>Exchanges</h2>
      <p>
        Size exchanges are free once per order. The replacement ships after the original is picked up and checked. If
        the new size is out of stock, we refund instead.
      </p>

      <h2>Refunds</h2>
      <p>
        Issued within <strong>5–7 business days</strong> after the item reaches us and passes inspection, to the original
        payment method. Delivery charges are not refunded unless the item was damaged, wrong or the mistake was ours.
      </p>

      <h2>In-store purchases</h2>
      <p>
        Exchanges within 7 days with the bill and tags. In-store purchases are exchange-only, not refundable, except for
        manufacturing defects.
      </p>

      <h2>Questions</h2>
      <p>Message <a href={site.instagram} target="_blank" rel="noopener">{instagramHandle}</a> on Instagram, or email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </PolicyPage>
  );
}
