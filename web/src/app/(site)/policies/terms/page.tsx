import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/PolicyPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of service",
  description: `Terms for shopping with ${site.name} online and in-store: pricing, orders, payment, cancellations, intellectual property and governing law.`,
  alternates: { canonical: "/policies/terms" },
  robots: { index: true, follow: false },
};

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of service" slug="terms" updated="November 2026">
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
        <li>An order is accepted when we send the confirmation email. We can refuse or cancel orders for stock, payment or fraud reasons.</li>
        <li>Stock is reserved for 15 minutes once you start checkout. If payment is not completed in that window the reservation is released.</li>
        <li>You can cancel before dispatch from Order History. After dispatch, use the returns process.</li>
      </ul>

      <h2>Payment</h2>
      <p>
        Online payments are processed by Razorpay. Phone-number OTP verification is required at checkout to confirm the
        delivery contact. We never see or store your card or UPI credentials.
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

      <h2>Accounts</h2>
      <p>
        Keep your login details confidential. You are responsible for activity under your account. We may suspend accounts
        used for fraud or abuse.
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
      <p><a href={`mailto:${site.email}`}>{site.email}</a></p>
    </PolicyPage>
  );
}
