import type { Metadata } from "next";
import { PageHeader } from "@/components/site/PageHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { primaryOutlet, site, formatHours } from "@/lib/site";
import { drop } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "FAQ — shipping, returns, sizing & store visits",
  description: `Answers about ${site.name}: store location and hours, shipping times across India, 7-day exchanges, payment methods and pre-shipment proof photos.`,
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
    group: "The seven shirts",
    items: [
      {
        q: "Why can I only see one shirt?",
        a: "There are seven. Sinful White is the first one out. The other six stay in the mist until it is their turn, and each one is announced on Instagram.",
      },
    ],
  },
  {
    group: "Sizing & fit",
    items: [
      {
        q: "How does Sinful White fit?",
        a: `Boxy and cropped, with dropped shoulders and long sleeves. It is made to be worn untucked. It comes in ${drop.sizes.join(", ")}, and the size guide has the measurements of each. If you are between sizes, message us.`,
      },
      {
        q: "Can I try before buying?",
        a: `You can try on what is in the store. ${drop.prebookFee !== null ? `${drop.name} is pre-book only, so check with us before you travel for it. ` : ""}Online, you get 7-day size exchanges on unworn pieces with tags on.`,
      },
    ],
  },
  {
    group: "Shipping & delivery",
    items: [
      {
        q: "When will my pre-booked shirt come?",
        a: "There is no ready date yet, and we will not guess one. When your shirt is ready we email you a link to pay the rest and give your delivery address. After that it goes out like any other order.",
      },
      {
        q: "How long does shipping take?",
        a: "Once an order is in stock and paid in full, we pack it within 1–3 business days. The courier then takes about 2–7 business days, depending on where you are. You get a tracking number once it is sent.",
      },
      {
        q: "Is shipping free?",
        a: `Delivery is ₹${drop.deliveryFee} per order anywhere in India our couriers serve, and free on orders of ₹1,999 and above. Each pre-booked shirt is its own order, and you pay its delivery when the shirt is ready.`,
      },
      {
        q: "What is pre-shipment proof?",
        a: "Before sealing your parcel we photograph the exact items going in. We send you the photos so you can see the condition it left the store in.",
      },
    ],
  },
  {
    group: "Cancelling, returns & exchanges",
    items: [
      {
        q: "Do I get the booking fee back if I cancel?",
        a: "No. If you cancel, the booking fee is not refunded. If you have already paid the rest and the shirt has not been sent, we send the rest back.",
      },
      {
        q: "What if Guild cancels my booking?",
        a: "You get back everything you paid, booking fee included. The same goes if we sell more shirts than we have, or cannot deliver.",
      },
      {
        q: "What is the return policy?",
        a: "7 days from delivery for unused, unwashed items with original tags. Message us with your booking number or order details and we arrange a pickup. You get back the full price of the item, and for a pre-booked shirt that includes the booking fee. Delivery is not refunded unless the item was damaged, wrong or the mistake was ours.",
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
        a: `UPI, credit and debit cards. ${drop.prebookFee !== null ? `${drop.name} is pre-book only for now. The pre-booking page shows what you pay now and later.` : "You order by message, and a person confirms the size, address and payment with you."} In-store we also take cash.`,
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
