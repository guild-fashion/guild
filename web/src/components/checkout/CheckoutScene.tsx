import Image from "next/image";
import type { ReactNode } from "react";
import { WorldTheme } from "@/components/sinful/WorldTheme";
import { drop } from "@/lib/catalog";
import "./checkout.css";

/** The empty road from the film, with the shirt hanging over it. */
export function CheckoutScene({ children }: { children: ReactNode }) {
  return (
    <div className="co">
      <WorldTheme />
      <div className="co-shirt">
        <Image src={drop.images.front} alt={`${drop.name} shirt, front`} width={1100} height={1100} priority sizes="(min-width: 1024px) 50vw, 60vw" />
      </div>
      <div className="co-body">{children}</div>
    </div>
  );
}
