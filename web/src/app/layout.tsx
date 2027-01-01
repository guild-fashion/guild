import type { Metadata, Viewport } from "next";
import { Big_Shoulders_Stencil, Faculty_Glyphic } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import "./sinful.css";
import { site } from "@/lib/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { clothingStoreJsonLd, websiteJsonLd } from "@/lib/jsonld";
import { REVEAL_GATE } from "@/lib/revealGate";
import { IN_APP_GATE } from "@/lib/inApp";
import { OpenOutside } from "@/components/site/OpenOutside";
import { StoreProviders } from "@/components/store/StoreProviders";
import { Visits } from "@/components/site/Visits";
import { SiteAnalytics } from "@/components/site/SiteAnalytics";

// Display face: big block letters with pieces missing, like a script you half know.
// One weight only, so no heading can come out thin or faked.
const display = Big_Shoulders_Stencil({
  weight: "900",
  adjustFontFallback: false, // Next has no size data for this face
  subsets: ["latin"],
  variable: "--font-stencil",
  display: "swap",
});

// The stencil's L reads as "I.", so SINFUL looked misspelt. This is the solid L
// from the same family (Big Shoulders, SIL Open Font License), and nothing else.
const solidL = localFont({
  src: "./fonts/big-shoulders-l.woff2",
  weight: "900",
  declarations: [{ prop: "unicode-range", value: "U+4C, U+6C" }],
  adjustFontFallback: false,
  variable: "--font-solid-l",
  display: "swap",
});

// Reading face: plain enough for policies and prices, cut like carved signs.
const sans = Faculty_Glyphic({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Streetwear & Hip-Hop Fashion in Kinnigoli, Mangalore`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "Guild Fashion Store",
    "streetwear India",
    "hip hop clothing",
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
    <html lang="en-IN" className={`${display.variable} ${solidL.variable} ${sans.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        <script dangerouslySetInnerHTML={{ __html: `${IN_APP_GATE};${REVEAL_GATE}` }} />
        <OpenOutside />
        <JsonLd data={[...clothingStoreJsonLd(), websiteJsonLd()]} />
        <StoreProviders>{children}</StoreProviders>
        <Visits />
        <SiteAnalytics />
      </body>
    </html>
  );
}
