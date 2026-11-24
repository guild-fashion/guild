import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/PolicyPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Returns & exchanges policy",
  description: `${site.name} 7-day return and size-exchange policy: what qualifies, how to request a return, reverse pickup and refund timelines.`,
  alternates: { canonical: "/policies/returns" },
};

export default function ReturnsPolicy() {
  return (
    <PolicyPage title="Returns & exchanges" slug="returns" updated="November 2026">
      <h2>The short version</h2>
      <p>
        <strong>7 days</strong> from delivery to request a return or size exchange on unworn, unwashed items with the
        original tags attached. We arrange the pickup. Refunds go back to your original payment method.
      </p>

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
        <li>Go to <strong>Order History</strong> in your account and pick the item.</li>
        <li>Choose <strong>Return</strong> or <strong>Exchange</strong> (and the new size).</li>
        <li>Pick a reason, add a photo if relevant, submit.</li>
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
        payment method. Shipping charges, if any, are non-refundable unless the return is due to our error.
      </p>

      <h2>In-store purchases</h2>
      <p>
        Exchanges within 7 days with the bill and tags. In-store purchases are exchange-only, not refundable, except for
        manufacturing defects.
      </p>

      <h2>Questions</h2>
      <p>Email <a href={`mailto:${site.email}`}>{site.email}</a> with your order number.</p>
    </PolicyPage>
  );
}
