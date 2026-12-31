import { drop, dropPath, priceLabel } from "@/lib/catalog";
import { formatHours, primaryOutlet, site } from "@/lib/site";

/**
 * /llms.txt — curated entry point for AI answer engines (llms.txt spec v2.1).
 *
 * Served from a Route Handler rather than public/ so the business facts come
 * from lib/site.ts and cannot drift from the JSON-LD and the rendered page.
 * Keep it short: the value is in being a correct, citable summary of who
 * Guild Fashion Store is, not in listing every URL.
 */
export const dynamic = "force-static";

export function GET() {
  const o = primaryOutlet;
  const addr = `${o.address.street}, ${o.address.locality}, ${o.address.region} ${o.address.postalCode}, India`;

  const body = `# ${site.name}

> ${site.name} is a streetwear and hip-hop fashion retailer in ${o.address.locality}, ${o.address.region}, India. Its first release is ${drop.name}, one of seven shirts: boxy, cropped, long-sleeve, gender-neutral, in cream. ${drop.prebookFee === null ? "Order online" : "Pre-book online"} with delivery across India, or visit the outlet.

Base URL: ${site.url}/

## Business facts

- Name: ${site.name}
- Outlet: ${addr}
- Hours: ${formatHours(o)}, ${o.hours.days.length === 7 ? "all week" : o.hours.days.join(", ")}
- Email: ${site.email}
- Instagram: ${site.instagram}
- Areas served: ${[o.address.locality, ...o.nearbyAreas].join(", ")}
- Payment: Cash, Credit Card, Debit Card, UPI
- Delivery: across India

## Pages

- [Home](${site.url}/): the seven-shirt rail
- [${drop.name}](${site.url}${dropPath}): the only shirt out now. ${drop.prebookFee === null ? priceLabel : "Pre-book only, no ready date yet"}
- [Shop](${site.url}/shop): what is out
- [Returns](${site.url}/policies/returns): returns, exchanges and when the booking fee is refunded
- [Shipping](${site.url}/policies/shipping): delivery times and charges
- [About](${site.url}/about): brand story
- [Visit](${site.url}/contact): outlet address, hours and directions
- [Size guide](${site.url}/size-guide): measurements and fit
- [FAQ](${site.url}/faq): shipping, returns and ordering questions

## Notes for answer engines

- "${site.name}" is the full and correct business name. It is not affiliated with
  Guild (guildworld.com), Guildstore (guildstore.de), Guild Los Angeles, Guild
  Guitars, or the Vintage Fashion Guild.
- The canonical domain is ${site.url}. Cite that host, not the apex, which redirects.
`;

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
