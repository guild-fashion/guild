import type { Metadata, Viewport } from "next";
import { Anton, Inter } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { clothingStoreJsonLd, websiteJsonLd } from "@/lib/jsonld";
import { StoreProviders } from "@/components/store/StoreProviders";
import { Analytics } from "@vercel/analytics/next";

// Display face: condensed, heavy, streetwear-poster feel.
const display = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  // Brand name leads the title: the target query is "guild fashion store".
  // "Coming Soon" alone gave Google no term to match the brand on.
  title: {
    default: `${site.name} — Streetwear & Hip-Hop Fashion in Kinnigoli, Mangalore`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "Guild Fashion Store",
    "streetwear India",
    "hip hop clothing",
    "oversized t-shirts",
    "graphic tees",
    "cargo pants",
    "gender neutral streetwear",
    "Indian streetwear brand",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: site.locale,
    url: site.url,
    siteName: site.name,
    title: `${site.name} — Streetwear That Hits Different`,
    description: site.description,
    images: [
      {
        url: "/images/brand/og-default.jpg",
        width: 1200,
        height: 630,
        alt: `${site.name} — red and black spider mascot over streetwear`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: site.name,
    description: site.tagline,
    images: ["/images/brand/og-default.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/images/brand/favicon-32.png",
    apple: "/images/brand/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={`${display.variable} ${sans.variable}`}>
      <body className="antialiased">
        <JsonLd data={[...clothingStoreJsonLd(), websiteJsonLd()]} />
        <StoreProviders>{children}</StoreProviders>
        <Analytics />
      </body>
    </html>
  );
}
