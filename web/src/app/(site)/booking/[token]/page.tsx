import type { Metadata } from "next";
import { BookingView } from "@/components/checkout/BookingView";
import { CheckoutScene } from "@/components/checkout/CheckoutScene";

// The link itself is the key to the booking, so it must not leak or be indexed.
export const metadata: Metadata = {
  title: "Your booking",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function BookingPage({ params, searchParams }: PageProps<"/booking/[token]">) {
  return (
    <CheckoutScene>
      <BookingView token={(await params).token} justPaid={(await searchParams).confirming === "1"} />
    </CheckoutScene>
  );
}
