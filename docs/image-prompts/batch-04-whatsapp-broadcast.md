# Image Batch 04 — WhatsApp broadcast visuals

**Status:** awaiting generation
**Paste everything inside the fenced block into Codex as one message.**

Why this batch exists:
- Every WhatsApp marketing template (see `docs/whatsapp-broadcast-setup.md` section 5) has an image header.
  The images live in `web/public/images/whatsapp/`, so Vercel serves them at a public URL that Meta can fetch.
- Images carry **one fixed headline only**. The changing offer ("₹300 off hoodies") goes in the message
  text, so one image works every week. AI-drawn prices and dates are where typos happen.
- `wa-07` is the in-store opt-in poster. It leaves an empty white square, and we paste a real, scannable
  QR code into it with code. AI-drawn QR codes don't scan.

---

````text
You are generating image assets for "Guild Fashion Store", a hip-hop / streetwear store whose FIRST
OUTLET is on the 1st floor of Star Plaza Building, Kinnigoli, Karnataka, India. Work inside the
repository at C:\Users\laksh\Desktop\guild. These images are WhatsApp marketing message headers and
statuses, so they are viewed small on a phone: bold, high-contrast, one focal point, readable at
360 px wide.

STYLE BIBLE (same as batches 01-03):
- Palette: near-black #0b0b0b, warm off-white #f3f1ec, signature red #c1121f, deep red #8a0b14,
  highlight red #ff2a3a.
- Mood: streetwear studio at night. Raw concrete, one red neon accent, warm pools of light, polished
  floor reflections. Confident and a little cinematic. Never clinical, never beige-corporate.
- Type: heavy condensed uppercase sans (like Anton), off-white or red, tight tracking. Spell EXACTLY the
  words given in quotes. No other words, prices, dates, phone numbers, or URLs anywhere.
- The Guild Spider mascot (red-and-black vinyl-toy spider, large glossy eyes, red hourglass on the
  abdomen) appears ONLY where a prompt says so. Match the existing renders in
  web/public/images/mascot/ (spider-wave.png, spider-excited.png, spider-bag.png, spider-point.png)
  exactly. Do not redesign it.
- The GUILD wordmark exists at web/public/images/brand/logo-wordmark.png (light version) and
  logo-wordmark-dark.png. When a prompt asks for the wordmark, composite that file; don't redraw it.
- Safe zone: keep all text and the mascot inside the central 80% of width and height. WhatsApp crops
  the edges on some phones.
- No real people's faces. No watermarks. Export JPG at quality 88, under 1 MB each (PNG only where stated).

For each item: generate at the exact size, save to the exact path (create folders), overwrite if
present. When done, print a table of id | path | size | KB | status.

================================================================================================
SECTION 1 — TEMPLATE HEADER IMAGES (1.91:1, shown above the message text)
================================================================================================

id: wa-01
path: web/public/images/whatsapp/wa-01-tonight-only.jpg
size: 1200x628
prompt: Night-time streetwear shop interior seen through a wide doorway: concrete wall, a chrome rail
of black and red hoodies and tees softly out of focus, one vertical red neon tube glowing on the right,
warm light spilling onto a glossy dark floor. Left half: huge stacked headline "TONIGHT" on line one
and "ONLY" on line two in off-white heavy condensed type, with a thin red underline. Small Guild Spider
(spider-point pose) hanging from a single silk thread at top right, pointing at the headline. Small
GUILD wordmark bottom-left. Urgent, exciting, evening energy.

id: wa-02
path: web/public/images/whatsapp/wa-02-new-drop.jpg
size: 1200x628
prompt: Studio flat-lay on black concrete: three folded streetwear pieces (a black oversized tee with
a red graphic, a red hoodie, cargo pants) and a pair of chunky sneakers, lit from one side with hard
light and long shadows. Torn red tape strips across one corner. Headline "NEW DROP" in huge off-white
condensed type over the left third. Guild Spider (spider-excited pose) peeking over the top edge of the
hoodie. GUILD wordmark bottom-left.

id: wa-03
path: web/public/images/whatsapp/wa-03-weekend-sale.jpg
size: 1200x628
prompt: Bold graphic poster style. Deep red #c1121f background with a subtle halftone and concrete
texture, black diagonal slash stripes across the right side. Headline "WEEKEND" (off-white) over
"SALE" (black, outlined in off-white), very large, left aligned. Guild Spider (spider-bag pose) at
right holding two shopping bags. GUILD wordmark bottom-left. Loud, street-poster feel, like a
wheat-pasted flyer.

id: wa-04
path: web/public/images/whatsapp/wa-04-back-in-stock.jpg
size: 1200x628
prompt: Close-up of a chrome clothing rail with a tight row of black and red hangers, one hanger in
front lit by a red spotlight, background falling to black. Headline "BACK IN STOCK" in off-white
condensed type across the upper left. Tiny Guild Spider (spider-hang pose) dangling from the rail on a
thread. GUILD wordmark bottom-left.

id: wa-05
path: web/public/images/whatsapp/wa-05-year-end-sale.jpg
size: 1200x628
prompt: Same night shop mood as wa-01 with a festive touch: a few warm string lights and red-foil
confetti in the air, bokeh. Headline "YEAR END SALE" in off-white condensed type, with "SALE" in
highlight red #ff2a3a. Guild Spider (spider-wave pose) wearing a tiny red beanie, waving at bottom
right. GUILD wordmark bottom-left. No Santa, no trees, no religious symbols.

================================================================================================
SECTION 2 — WHATSAPP STATUS / STORY (9:16, posted from the shop's WhatsApp and Instagram)
================================================================================================

id: wa-06
path: web/public/images/whatsapp/wa-06-tonight-only-status.jpg
size: 1080x1920
prompt: Vertical version of wa-01. Same shop at night, red neon, rail of clothes out of focus. Headline
"TONIGHT ONLY" stacked in the upper third. Guild Spider (spider-point pose) on a silk thread in the
middle right, pointing down. The lower 35% is a calm dark gradient left EMPTY (the owner types the
offer there with the WhatsApp text tool). GUILD wordmark small at top centre. Keep the top 220 px and
bottom 260 px free of anything important (phone UI covers them).

================================================================================================
SECTION 3 — IN-STORE OPT-IN POSTER (print, A4 portrait)
================================================================================================

id: wa-07
path: web/public/images/whatsapp/wa-07-optin-poster.png
size: 2480x3508 (A4 at 300 dpi), PNG
prompt: Print poster, near-black background with subtle concrete texture and a red glow at the bottom.
Top: GUILD wordmark (composite logo-wordmark.png) centred, 1400 px wide. Below it a headline in
off-white heavy condensed type on two lines: "GET OFFERS" / "ON WHATSAPP". Below that, one line in
red: "SCAN • SAY HI • DONE". Centre: a PURE WHITE #ffffff empty square, exactly 1100x1100 px, with
its top-left corner at x=690, y=1500, with 40 px rounded corners and a thin red #c1121f 12 px border
around it. Leave it completely blank (a real QR code is pasted there later). Guild Spider
(spider-wave pose) sitting on the top-right corner of the white square, waving. Under the square, small
off-white text: "Tonight-only deals. New drops first. Reply STOP anytime." Bottom: "1ST FLOOR, STAR
PLAZA, KINNIGOLI" in small red uppercase. Keep 120 px margins clear for printing.

================================================================================================
SECTION 4 — WELCOME + PROFILE
================================================================================================

id: wa-09
path: web/public/images/whatsapp/wa-09-welcome.jpg
size: 1200x628
prompt: Warm welcome card. Black background, a red neon outline of a spider web glowing in the right
half. Headline "WELCOME TO THE GUILD" in off-white condensed type over two lines on the left. Guild
Spider (spider-wave pose) in the centre of the neon web, waving. GUILD wordmark bottom-left. Friendly,
not salesy.

id: wa-10
path: web/public/images/whatsapp/wa-10-profile.png
size: 640x640, PNG
prompt: WhatsApp profile photo. Solid #c1121f red background. Centred: the Guild Spider (spider-idle
pose), large, filling about 70% of the frame, with a subtle dark drop shadow. No text. It must read
clearly when cropped to a circle, so keep everything inside the central circle with 40 px padding.
````

---

## After Codex finishes

1. Check that every headline is spelled correctly. Regenerate any image with a typo. Don't fix text by hand.
2. We generate the QR code for `wa-07` (a `wa.me/91XXXXXXXXXX?text=Hi%20Guild%2C%20add%20me%20to%20drops` link
   for the shop's WhatsApp number) and paste it into the white square. Send us the number first.
3. Commit and deploy, then use `https://<site>/images/whatsapp/wa-0X-*.jpg` as the template header samples.
