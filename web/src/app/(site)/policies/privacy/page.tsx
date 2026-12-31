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
    <PolicyPage title="Privacy" slug="privacy" updated="December 2026">
      <p>
        This policy explains what {site.name} (&quot;we&quot;) collects, why, and what you can do about it. It applies to
        this website and to in-store interactions where we record your details (for example, exchange slips).
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Contact details:</strong> the name, phone number or social account you message us from. This site has no customer accounts.</li>
        <li><strong>Pre-bookings:</strong> the name, mobile number, email and size you enter, and your delivery address when you pay the balance. We use them to run that booking and contact you about it.</li>
        <li><strong>Order details:</strong> items, sizes, delivery address, past orders, pre-shipment proof photos.</li>
        <li><strong>Payment:</strong> we keep the payment reference and status, never your card number or UPI PIN.</li>
        <li><strong>Messages:</strong> anything you send us by Instagram, WhatsApp or email. Those apps have their own privacy policies.</li>
        <li><strong>Technical:</strong> device, browser, approximate location from IP, pages viewed. Used for analytics and fraud prevention.</li>
        <li><strong>Shopping bag:</strong> stored in your browser (local storage), not on our servers. It reaches us only when you send the order.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To process and deliver your order and handle returns.</li>
        <li>To send order confirmations, tracking updates and respond to queries.</li>
        <li>To keep the store secure and prevent fraud.</li>
        <li>To understand what sells and improve the site.</li>
        <li>Marketing only if you opt in; unsubscribe any time.</li>
      </ul>

      <h2>Who we share it with</h2>
      <ul>
        <li>Razorpay, which takes payments on this site (name, phone, email), and your bank or payment app.</li>
        <li>Resend, which delivers our booking emails (name, email, booking details; the address once you pay the balance).</li>
        <li>Courier partners for delivery and pickups (name, phone, address).</li>
        <li>Analytics providers (aggregated, non-identifying where possible).</li>
        <li>Authorities, where legally required.</li>
      </ul>
      <p>We do not sell your data.</p>

      <h2>Retention</h2>
      <p>
        Order and invoice records are kept for the period required by Indian tax law (currently 8 years). Messages are
        kept for 12 months.
      </p>

      <h2>Your rights</h2>
      <p>
        Under the Digital Personal Data Protection Act, 2023 you can ask to access, correct or delete your personal data,
        and withdraw consent for marketing. Email <a href={`mailto:${site.email}`}>{site.email}</a>; we respond within
        30 days.
      </p>

      <h2>Cookies</h2>
      <p>
        The store does not set login or advertising cookies. We count visits with Vercel Web Analytics, which works
        without cookies.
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
