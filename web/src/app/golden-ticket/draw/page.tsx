import type { Metadata } from "next";
import { LiveDraw } from "./LiveDraw";

/** The founder's laptop screen for Instagram Live; not linked for customers. */
export const metadata: Metadata = {
  title: "Golden Ticket Live Draw",
  description: "The Guild Golden Ticket live draw for a PS5 + GTA 6.",
  robots: { index: false, follow: false },
};

export default function GoldenTicketDrawPage() {
  return <LiveDraw />;
}
