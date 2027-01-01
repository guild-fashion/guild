import type { NextConfig } from "next";

const mediaHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_MEDIA_URL ?? "http://127.0.0.1:8000");
  } catch {
    return new URL("http://127.0.0.1:8000");
  }
})();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Category pages are gone until there is more than one shirt.
  redirects: async () => [
    { source: "/shop/:category", destination: "/shop", permanent: false },
    { source: "/coming-soon", destination: "/", permanent: false },
    { source: "/golden-ticket/:path*", destination: "/", permanent: false },
  ],
  // Tailwind v4 via the Turbopack loader (no PostCSS config needed).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Django serves product photos from /media/. Local dev hits 127.0.0.1:8000.
    remotePatterns: [
      {
        protocol: mediaHost.protocol.replace(":", "") as "http" | "https",
        hostname: mediaHost.hostname,
        port: mediaHost.port || undefined,
        pathname: "/media/**",
      },
      {
        protocol: "https",
        hostname: "*.onrender.com",
        pathname: "/media/**",
      },
    ],
    // Local IP optimisation is blocked by default in Next 16; needed only for dev.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
  },
};

export default nextConfig;
