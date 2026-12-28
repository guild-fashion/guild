# WhatsApp Broadcasts — setup guide

Goal: send an offer to every customer in a few taps, e.g. a quiet Friday evening becomes
"Tonight only, till 8:30 PM: ₹300 off any hoodie".

Contact list: `customers/Guild_Customers_Clean.xlsx` (sheet **Broadcast List**, 534 unique numbers) and
`customers/whatsapp_broadcast_contacts.csv` (`name, greeting_name, phone` in `91XXXXXXXXXX` format).
The `customers/` folder is gitignored because it holds personal data. Never commit it.

---

## 1. Read this before the first send

1. **Opt-in is mandatory.** Meta's policy says a business may only send marketing messages to people
   who agreed to get them. India's DPDP Act 2023 also requires consent. A phone number written in the
   billing software is **not** opt-in. If many people block or report the first blast, Meta lowers
   the number's quality rating. A low rating cuts the sending limit, and repeated reports can ban
   the number.
2. **Recommended warm-up:**
   - Put the opt-in QR poster (image batch 04, `wa-07`) at the counter and the trial room. Scanning it
     opens WhatsApp with "Hi Guild, add me to drops". That message is the opt-in, and it is logged.
   - Ask at billing: "Want Friday offers on WhatsApp?" Tick yes in the bill software.
   - Post an Instagram story with the same link.
   - For the existing 534 numbers: send **one** first message that says who we are, why they got it,
     and gives a "Stop offers" button. Remove everyone who taps Stop or blocks. Never message them again.
3. **Sending limits.** A new number can message about **250 unique people per 24 h** until Meta
   verifies the business. After verification the limit goes up (2,000, then 10,000, and higher).
   534 contacts in one evening needs business verification, so do that first.
4. **Cost.** Meta charges per delivered marketing message. In India this is roughly ₹0.8–0.9 each
   (check the current rate card in WhatsApp Manager). One blast to 534 people costs about ₹450–500.
   Replies from customers inside 24 h are free.
5. **Marketing caps.** Meta limits how many marketing messages one person gets from all businesses.
   Some messages will not deliver (error 131049). This is normal. Don't resend in a loop.

---

## 2. Pick a route

| | A. Direct Cloud API (Meta) + our backend | B. No-code provider (AiSensy, Interakt, WATI, Gallabox) |
|---|---|---|
| Monthly fee | ₹0 (pay Meta per message only) | about ₹1,000–3,500/month **plus** Meta's per-message fee |
| Who builds it | We add a "Broadcast" screen and a send job to the Django backend | Nothing to build; upload the CSV in their dashboard |
| Send on a Friday | Owner opens `/admin` → Broadcast → pick template, type offer, Send | Owner opens the provider's phone app → Broadcast → Send |
| Opt-out handling | We store STOP replies and skip them automatically | Built in |
| Lock-in | None; we own the code and data | Contacts and history live on their platform |

**Recommendation: Route A.** We already run the Django backend on Render, there is no monthly fee, and
it can join the admin redesign later. Pick Route B only if the owner needs this working this week with
zero build time.

---

## 3. Meta setup (the owner or you do this; we cannot create accounts for you)

Do these steps in order, logged in as the owner (Namith) or as someone he adds as an admin.

1. **Business portfolio.** Go to business.facebook.com. Create or confirm a portfolio named
   **Guild Fashion Store**. Use the same legal name and address as the GST certificate
   (1st Floor, Star Plaza Building, Kinnigoli, Karnataka 574150).
2. **Business verification.** In Business Settings, open Security Center and start verification. Upload
   the GST certificate (or Udyam or shop licence) and a utility bill or bank statement that shows the
   same name and address. Verification usually takes 1–5 working days.
3. **Meta app.** Go to developers.facebook.com, choose My Apps, then Create App. Pick type
   **Business**, name it `guild-whatsapp`, and link it to the portfolio. Add the **WhatsApp** product.
4. **Phone number.** In WhatsApp, open API Setup and choose Add phone number. Two options:
   - **New SIM (simplest).** Use a number that is not on any WhatsApp app. Verify it by SMS or call.
   - **Keep the shop's current WhatsApp Business app number.** Use the "coexistence" onboarding, so the
     app keeps working on the phone and the API sends broadcasts from the same number. Tell us if you
     want this route. It changes the signup flow.
   - Display name: **Guild Fashion Store**. Meta reviews this name, and it must match the logo and website.
5. **Payment method.** In WhatsApp Manager, open Payment settings and add a card for message billing.
6. **System user and permanent token.** In Business Settings, open Users, then System users, and add an
   **Admin** system user named `guild-api`. Assign it the app (full control) and the WhatsApp account
   (full control). Generate a token that **never expires**, with these permissions:
   `whatsapp_business_messaging`, `whatsapp_business_management`.
7. **Business profile.** Fill in the WhatsApp profile: logo (`web/public/images/brand/logo-square.png`),
   description, address, email `info@guildstore.online`, website `https://www.guildstore.online`,
   and hours (09:30–20:30). Keep these byte-identical to `web/src/lib/site.ts` — this profile is a
   public listing, and NAP that disagrees with the site suppresses local ranking.

---

## 4. What to send us (Route A)

Paste these IDs in chat. They are not secret:

- [ ] WhatsApp Business Account ID (WABA ID)
- [ ] Phone Number ID (not the phone number itself)
- [ ] App ID
- [ ] Business verification status (pending or verified)
- [ ] The shop's Google Maps link (used for the "Get directions" button)

**Do not paste the access token in chat.** Add it on Render yourself: open the `guild-api` service,
go to Environment, and add `WHATSAPP_TOKEN`. We will also add `WHATSAPP_PHONE_NUMBER_ID`,
`WHATSAPP_WABA_ID`, and a webhook verify token that we generate.

**What we build after that:**

1. `Customer` and `BroadcastOptIn` models. We import the CSV, and each number gets a status:
   `opted_in`, `unknown`, or `stopped`.
2. A webhook at `/api/whatsapp/webhook/`. It records delivery and read receipts, records STOP and
   "Stop offers" replies, and records new "Hi Guild" opt-ins from the QR poster.
3. A Broadcast admin page. Choose a template, fill in the offer text, see the number of recipients and
   the estimated cost, then Send. A background job sends at about 20 messages per second and skips
   anyone marked `stopped`.
4. A report for each broadcast: sent, delivered, read, and failed (with the reason).

---

## 5. Message templates (submit in WhatsApp Manager → Message templates)

Marketing templates need Meta's approval, which usually takes minutes and at most 24 h. Each template
is approved once, then reused every week with new values. `{{1}}` is the greeting name from the
CSV (`there` for shared family numbers). `{{2}}` is the offer you type on the day.

### `friday_tonight` — Marketing, English
- **Header:** image (`wa-01`, `https://<site>/images/whatsapp/wa-01-tonight-only.jpg`)
- **Body:**
  > Hey {{1}} 👋 Tonight only at Guild: **{{2}}**.
  > Valid till 8:30 PM today. Show this message at the counter.
  > 📍 1st Floor, Star Plaza, Kinnigoli
- **Footer:** Guild Fashion Store · First Outlet
- **Buttons:** URL "Get directions" (Maps link) · Quick reply "Stop offers"

### `new_drop` — Marketing
- Header image `wa-02`
- Body: "Hey {{1}}, fresh drop just landed at Guild: {{2}}. Sizes go fast, so come early. 📍 Star Plaza, Kinnigoli"
- Buttons: URL "See the drop" (site or Instagram) · Quick reply "Stop offers"

### `weekend_sale` — Marketing
- Header image `wa-03`
- Body: "Hey {{1}}, Guild weekend sale: {{2}}. Saturday and Sunday, 9:30 AM–8:30 PM. 📍 Star Plaza, Kinnigoli"
- Buttons: URL "Get directions" · Quick reply "Stop offers"

### `welcome_optin` — Marketing (automatic reply when someone scans the QR)
- Header image `wa-09`
- Body: "Welcome to the Guild, {{1}} 🕷️ You'll get our drops and tonight-only offers here, about once a week at most. Reply STOP any time."

Rules that keep the number healthy: send at most one marketing message a week. Send between 5 PM
and 7 PM for same-evening offers. Always include "Stop offers".
