"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { useSoldOut } from "@/components/checkout/useSoldOut";
import { useCart } from "@/components/store/CartContext";
import { drop, dropGarment, priceLabel } from "@/lib/catalog";
import { orderChannel, orderChannelLabel, orderUrl } from "@/lib/order";
import { primaryOutlet } from "@/lib/site";

const ASK = `Hi Guild, I want the ${drop.name} shirt. What sizes do you have?`;

/**
 * Pre-booking while data/drop.ts has a prebookFee, then size + bag. With no
 * price or sizes yet, a real person to message. `brief` leaves the details to the product page.
 */
export function OrderPanel({ brief = false }: { brief?: boolean }) {
  const { add, open } = useCart();
  const soldOut = useSoldOut();
  const available = drop.sizes.filter((s) => !soldOut.sizes.includes(s));
  const [size, setSize] = useState<string | null>(null);
  const [nudge, setNudge] = useState(false);

  return (
    <div className="sw-order">
      {/* While it is pre-book only, the price is on the pre-booking page and nowhere else. */}
      {drop.prebookFee === null && <p className="flex items-baseline gap-3">
        <span className={clsx("font-semibold tabular-nums", drop.price === null ? "text-base" : "text-2xl")}>{priceLabel}</span>
        {drop.price !== null && <span className="text-xs opacity-75">MRP, all taxes included</span>}
        {drop.price !== null && drop.mrp !== null && drop.mrp > drop.price && (
          <s className="text-sm tabular-nums opacity-60">₹{drop.mrp.toLocaleString("en-IN")}</s>
        )}
      </p>}

      {drop.prebookFee !== null && soldOut.all ? (
        <div role="status">
          <p className="display text-4xl">Sold out</p>
          <p className="mt-3 text-sm leading-relaxed opacity-85">Every {drop.name} is taken. If you pre-booked one, yours is safe.</p>
        </div>
      ) : drop.prebookFee !== null ? (
        <>
          {!brief && <p className="text-sm leading-relaxed opacity-85">
            Sizes {available.join(", ")}.{soldOut.sizes.length > 0 && ` ${soldOut.sizes.join(", ")} sold out.`}
          </p>}
          <Link href="/checkout" className="sw-cta mt-4">Pre-book</Link>
        </>
      ) : dropGarment ? (
        <>
          <div className="mt-5 flex items-center justify-between text-xs opacity-80">
            <span id="size-label">{nudge && !size ? "Pick a size first" : "Size"}</span>
            <Link href="/size-guide" className="underline underline-offset-4">Size guide</Link>
          </div>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-labelledby="size-label">
            {drop.sizes.map((s) => (
              <button
                key={s}
                type="button"
                disabled={soldOut.sizes.includes(s)}
                aria-pressed={size === s}
                onClick={() => setSize(s)}
                className="sw-size"
              >
                {s}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={available.length === 0}
            className="sw-cta mt-5"
            onClick={() => {
              if (!size || !dropGarment) return setNudge(true);
              add(dropGarment, size);
            }}
          >
            {available.length === 0 ? "Sold out" : "Add to bag"}
          </button>
          <button type="button" onClick={open} className="mt-3 w-full text-center text-xs underline underline-offset-4 opacity-80">
            View bag
          </button>
        </>
      ) : (
        <>
          <a
            className="sw-cta mt-5"
            href={orderUrl(ASK)}
            target="_blank"
            rel="noopener"
            onClick={() => {
              if (orderChannel === "instagram") navigator.clipboard?.writeText(ASK).catch(() => {});
            }}
          >
            Message us on {orderChannelLabel}
          </a>
          <p className="mt-3 text-xs leading-relaxed opacity-75">
            Sizes go up with the price. Or <Link href="/contact" className="underline underline-offset-4">try it on in {primaryOutlet.label}</Link>.
          </p>
        </>
      )}
    </div>
  );
}
