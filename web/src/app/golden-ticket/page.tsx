import type { Metadata } from "next";
import { GoldenTicket } from "@/components/golden-ticket/GoldenTicket";

const title = "You've got a Golden Ticket";
const description =
  "Tap to open it. One Golden Ticket customer gets a PS5 + GTA 6, revealed live on Instagram on 31 December.";
const image = {
  url: "/images/golden-ticket/ticket-og.jpg",
  width: 1200,
  height: 630,
  alt: "A brushed gold Guild ticket engraved Golden Ticket, Kinnigoli",
};

/** Shared by WhatsApp link only, so it stays out of search and the sitemap. */
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/golden-ticket" },
  robots: { index: false, follow: false },
  openGraph: { type: "website", url: "/golden-ticket", title, description, images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image.url] },
};

export default function GoldenTicketPage() {
  return <GoldenTicket />;
}
