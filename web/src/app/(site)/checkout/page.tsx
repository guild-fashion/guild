import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CheckoutScene } from "@/components/checkout/CheckoutScene";
import { formatINR } from "@/lib/api";
import { drop, dropPath } from "@/lib/catalog";

export const metadata: Metadata = {
  title: `Pre-book ${drop.name}`,
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  if (drop.prebookFee === null || drop.price === null) redirect(dropPath);
  return (
    <CheckoutScene>
      <CheckoutForm fee={drop.prebookFee} rest={drop.price - drop.prebookFee + drop.deliveryFee}>
        <p className="mb-7 mt-4 leading-relaxed">{drop.name} costs {formatINR(drop.price)}. That includes the {formatINR(drop.prebookFee)} you pay now. Delivery is {formatINR(drop.deliveryFee)} anywhere in India, and you pay it with the rest when the shirt is ready. There is no ready date yet. We email you when it is.</p>
      </CheckoutForm>
    </CheckoutScene>
  );
}
