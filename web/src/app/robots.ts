import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

const PRIVATE = ["/cart", "/checkout", "/booking/", "/account", "/orders", "/api/"];

/**
 * AI answer engines use separate user-agents from their training crawlers.
 * These are the retrieval agents that fetch a page to cite it in an answer —
 * they are listed explicitly so a future blanket block of training crawlers
 * (GPTBot, CCBot, Google-Extended) does not also remove the brand from
 * AI search results.
 */
const AI_ANSWER_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Applebot",
  "Applebot-Extended",
  "Google-Extended",
  "Bingbot",
  "DuckAssistBot",
  "cohere-ai",
  "YouBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_ANSWER_AGENTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/").replace(/\/$/, ""),
  };
}
