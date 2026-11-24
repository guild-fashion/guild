import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site, formatHours } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ — shipping, returns, sizing & the Kinnigoli store",
  description: `Answers about ${site.name}: where the ${primaryOutlet.label} store is, opening hours, shipping times across India, 7-day exchanges, payment methods and pre-shipment proof photos.`,
  alternates: { canonical: "/faq" },
};

const crumbs = [{ name: "Home", path: "/" }, { name: "FAQ", path: "/faq" }];

const FAQ: { group: string; items: { q: string; a: string }[] }[] = [
  {
    group: "The store",
    items: [
      {
        q: "Where is Guild Fashion Store?",
        a: `Our first outlet is at ${primaryOutlet.address.street}, ${primaryOutlet.label}, ${primaryOutlet.address.region} ${primaryOutlet.address.postalCode}. Search "Guild Fashion Store Kinnigoli" on Google Maps; it is about 25 minutes from Mangalore.`,
      },
      {
        q: "What are the opening hours?",
        a: `Every day, ${formatHours()}. That includes Sundays and most public holidays. Festival-day changes are posted on Instagram.`,
      },
      {
        q: "Is it a men's store?",
        a: "No. We stock hip-hop and streetwear fashion, and most of it is gender-neutral by design. If the fit works for you, it is for you.",
      },
      {
        q: "Are you opening more outlets?",
        a: "Yes. Kinnigoli is the first outlet. The next location will be announced on Instagram first.",
      },
    ],
  },
  {
    group: "Sizing & fit",
    items: [
      {
        q: "How do oversized pieces fit?",
        a: "Oversized tees and hoodies are cut roomy with dropped shoulders. If you want the intended drop, take your usual size. If you prefer a closer fit, go one size down. The size guide lists chest and length per size.",
      },
      {
        q: "Can I try before buying?",
        a: "In-store, always. Online, you get 7-day size exchanges on unworn pieces with tags on.",
      },
    ],
  },
  {
    group: "Shipping & delivery",
    items: [
      {
        q: "How long does shipping take?",
        a: "Orders are processed within 1–3 business days and delivered in 3–7 business days anywhere in India via tracked courier. You get SMS and email tracking updates.",
      },
      {
        q: "Is shipping free?",
        a: "Free on orders over ₹1,999. Below that, shipping is calculated at checkout based on weight and pincode.",
      },
      {
        q: "What is pre-shipment proof?",
        a: "Before sealing your parcel we photograph the exact items going in. The photos are attached to your order page so you can see the condition it left the store in.",
      },
    ],
  },
  {
    group: "Returns & exchanges",
    items: [
      {
        q: "What is the return policy?",
        a: "7 days from delivery for unused, unwashed items with original tags. Request it from Order History in your account; we arrange a reverse pickup.",
      },
      {
        q: "What can't be returned?",
        a: "Innerwear, socks, custom-tailored pieces and final clearance items, unless they arrived damaged or incorrect.",
      },
      {
        q: "How long do refunds take?",
        a: "Once the item is received and checked, refunds go back to the original payment method within 5–7 business days.",
      },
    ],
  },
  {
    group: "Payments",
    items: [
      {
        q: "Which payment methods do you accept?",
        a: "UPI (Google Pay, PhonePe, Paytm), credit and debit cards, and net banking through Razorpay. In-store we also take cash.",
      },
      {
        q: "Is cash on delivery available?",
        a: "Not yet. We are working on it.",
      },
    ],
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.flatMap((g) =>
      g.items.map((it) => ({
        "@type": "Question",
        name: it.q,
        acceptedAnswer: { "@type": "Answer", text: it.a },
      })),
    ),
  };

  return (
    <>
      <JsonLd data={[breadcrumbJsonLd(crumbs), faqJsonLd]} />
      <PageHeader eyebrow="Help" title="Questions, answered" crumbs={crumbs} />
      <div className="mx-auto max-w-4xl px-5 pb-20 md:px-8">
        {FAQ.map((g) => (
          <section key={g.group} className="mb-10">
            <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-guild-red-glow">{g.group}</h2>
            <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-guild-ink">
              {g.items.map((it) => (
                <details key={it.q} className="group px-5 py-4 open:bg-white/[0.03]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-guild-bone">
                    {it.q}
                    <span className="text-guild-ash transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-guild-ash">{it.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
