import type { Metadata } from "next";
import { ComingSoon } from "@/components/site/ComingSoon";
import { site } from "@/lib/site";

const description = `${site.name}: streetwear and hip-hop fashion in Kinnigoli, Karnataka. The online store is launching soon; the outlet is open now.`;

/** What production shows until LAUNCH_AT. See src/proxy.ts. */
export const metadata: Metadata = {
  description,
  openGraph: { type: "website", url: "/", title: site.name, description, images: ["/images/brand/og-default.jpg"] },
};

export default function ComingSoonPage() {
  return <ComingSoon />;
}
