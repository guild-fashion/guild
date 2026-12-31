# Golden Ticket: the website half

`page.tsx` is the page at `/golden-ticket`; the rest of this folder is what it uses. The server half is
`backend/store/golden_ticket/`, and its README says why there are two.

`draw/` is the founder's full-screen Instagram Live draw at `/golden-ticket/draw`. It is not linked
from the customer page. Its moving wall adds visual-only pairs, but a fair draw can only pick a real
eligible ticket.

## What stays outside, and why

- `web/public/images/golden-ticket/`: pictures only have a web address from `public/`, and WhatsApp
  link previews already use that address.
- One rule in `web/src/proxy.ts` that keeps this page open before the launch.

The checkout uses `isIndianMobile` from `ticketNumber.ts`. Move it out before deleting this folder.
