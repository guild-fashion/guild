import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/PolicyPage";
import { instagramHandle, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: `Terms for shopping with ${site.name} online and in-store: pricing, orders, payment, cancellations, intellectual property and governing law.`,
  alternates: { canonical: "/policies/terms" },
  robots: { index: true, follow: false },
};

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of service" slug="terms" updated="December 2026">
      <p>
        By using this website or buying from {site.name} you agree to these terms. If you do not agree, please do not
        place an order.
      </p>

      <h2>Who we are</h2>
      <p>
        {site.name}, a retail clothing business operating from {site.outlets[0].address.street},{" "}
        {site.outlets[0].address.locality}, {site.outlets[0].address.region} {site.outlets[0].address.postalCode}, India.
      </p>

      <h2>Pricing</h2>
      <ul>
        <li>All prices are in Indian Rupees and inclusive of GST.</li>
        <li>Prices can change without notice; the price at the time you place the order is what you pay.</li>
        <li>If an item is listed at an obviously wrong price we may cancel and refund the order.</li>
      </ul>

      <h2>Orders</h2>
      <ul>
        <li>You pre-book on this site or order by message.</li>
        <li>A pre-booking holds one shirt in your size once its booking fee is paid.</li>
        <li>An order by message is accepted when a person at the store confirms it with you. If payment does not arrive in the time we agree with you, the item goes back on sale.</li>
        <li>We can refuse or cancel orders for stock, payment or fraud reasons. If we do, we send back everything you paid for that order.</li>
      </ul>

      <h2>Pre-booking and the booking fee</h2>
      <ul>
        <li>The booking fee is part of the price of the shirt, not an extra charge. The pre-booking page shows the amount before you pay.</li>
        <li><strong>If you cancel, the booking fee is not refunded.</strong> If you have already paid the rest and the shirt has not been sent, we send the rest back.</li>
        <li><strong>If we cancel, sell more shirts than we have, or cannot deliver, you get back everything you paid</strong>, booking fee included.</li>
        <li>There is no ready date yet. We email you a link to pay the rest when the shirt is ready.</li>
      </ul>

      <h2>Cancelling</h2>
      <p>
        You can cancel any time before your order is sent. Message <a href={site.instagram} target="_blank" rel="noopener">{instagramHandle}</a> on
        Instagram with your booking number, or your name and order date. Once it has been sent, use
        the <a href="/policies/returns">returns process</a>.
      </p>

      <h2>Payment</h2>
      <p>
        Pre-bookings are paid on this site by UPI or card, through Razorpay: the booking fee first, then the rest of the
        price plus delivery when the shirt is ready. Other orders are paid using the details a person at the store sends you. Nobody
        from Guild will ever message or call you for your card number, UPI PIN or OTP.
      </p>

      <h2>Delivery, returns and refunds</h2>
      <p>
        Governed by our <a href="/policies/shipping">Shipping</a> and <a href="/policies/returns">Returns &amp; exchanges</a> policies.
      </p>

      <h2>Product information</h2>
      <p>
        We try to show colours and fits accurately. Screens differ; small variations in shade are not defects. Measurements
        in the size guide have a ±0.5 inch tolerance.
      </p>

      <h2>Intellectual property</h2>
      <p>
        The Guild name, logo, spider mascot, photography and site content belong to {site.name}. Do not reproduce them
        without written permission.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent permitted by law, our liability for any order is limited to the amount you paid for it. We are not
        liable for indirect losses or courier delays outside our control.
      </p>

      <h2>Governing law</h2>
      <p>
        These terms are governed by the laws of India. Disputes fall under the jurisdiction of the courts of Mangalore,
        Karnataka.
      </p>

      <h2>Contact</h2>
      <p>Message <a href={site.instagram} target="_blank" rel="noopener">{instagramHandle}</a> on Instagram, or email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </PolicyPage>
  );
}
