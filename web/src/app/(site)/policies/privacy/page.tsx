import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/PolicyPage";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `What personal data ${site.name} collects when you shop online or in-store, how it is used, who it is shared with, and your rights under Indian law.`,
  alternates: { canonical: "/policies/privacy" },
  robots: { index: true, follow: false },
};

export default function PrivacyPolicy() {
  return (
    <PolicyPage title="Privacy" slug="privacy" updated="November 2026">
      <p>
        This policy explains what {site.name} (&quot;we&quot;) collects, why, and what you can do about it. It applies to
        this website and to in-store interactions where we record your details (for example, exchange slips).
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> name, email, phone number, password (stored hashed, never in plain text).</li>
        <li><strong>Order details:</strong> items, sizes, delivery address, order history, pre-shipment proof photos.</li>
        <li><strong>Payment:</strong> handled by Razorpay. We receive a payment reference and status, never your card number or UPI PIN.</li>
        <li><strong>Messages:</strong> anything you send through the contact form or email.</li>
        <li><strong>Technical:</strong> device, browser, approximate location from IP, pages viewed. Used for analytics and fraud prevention.</li>
        <li><strong>Shopping bag:</strong> stored in your browser (local storage), not on our servers, until you check out.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To process and deliver your order and handle returns.</li>
        <li>To send order confirmations, OTPs, tracking updates and respond to queries.</li>
        <li>To keep the store secure and prevent fraud.</li>
        <li>To understand what sells and improve the site.</li>
        <li>Marketing only if you opt in; unsubscribe any time.</li>
      </ul>

      <h2>Who we share it with</h2>
      <ul>
        <li><strong>Razorpay</strong> for payments.</li>
        <li><strong>Shiprocket</strong> and its courier partners for delivery and pickups (name, phone, address).</li>
        <li><strong>MSG91</strong> for OTP SMS; our email provider for transactional email.</li>
        <li>Analytics providers (aggregated, non-identifying where possible).</li>
        <li>Authorities, where legally required.</li>
      </ul>
      <p>We do not sell your data.</p>

      <h2>Retention</h2>
      <p>
        Order and invoice records are kept for the period required by Indian tax law (currently 8 years). Account data is
        kept until you delete your account. Contact-form messages are kept for 12 months.
      </p>

      <h2>Your rights</h2>
      <p>
        Under the Digital Personal Data Protection Act, 2023 you can ask to access, correct or delete your personal data,
        and withdraw consent for marketing. Email <a href={`mailto:${site.email}`}>{site.email}</a>; we respond within
        30 days.
      </p>

      <h2>Cookies</h2>
      <p>
        We use strictly necessary cookies for login sessions and security, and analytics cookies to measure traffic. You
        can block analytics cookies in your browser without affecting checkout.
      </p>

      <h2>Children</h2>
      <p>The site is not directed at children under 18. We do not knowingly collect their data.</p>

      <h2>Changes</h2>
      <p>If this policy changes materially we will note it here with a new date.</p>

      <h2>Contact</h2>
      <p>{site.name}, {site.outlets[0].address.street}, {site.outlets[0].address.locality} {site.outlets[0].address.postalCode}. <a href={`mailto:${site.email}`}>{site.email}</a></p>
    </PolicyPage>
  );
}
