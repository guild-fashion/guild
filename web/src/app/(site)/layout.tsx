import type { ReactNode } from "react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";

/**
 * Conventional pages (shop, product, about, contact, policies).
 * The home stage lives outside this group and draws its own chrome.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex min-h-dvh flex-col bg-guild-black"
      style={{ backgroundImage: "url(/images/ui/web-texture.webp)", backgroundSize: 1024 }}
    >
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
