# Image Batch 02 — Guild-owned stage backdrops, page heroes, product-angle pipeline

**Status:** awaiting generation
**Paste everything inside the fenced block into Codex as one message.**

Why this batch exists:
- The stage currently uses the Delta Archive studio photo (`garments/stage-bg.jpg`, landscape 1024x554). It's a placeholder and it's not ours. We need a **Guild** backdrop in **three aspect ratios** (desktop, tablet, phone) so the rail lands on the rod at every size.
- The onboarding room (`onboarding/room-bg.png`) is portrait-only; on desktop it stretches. Needs a landscape twin.
- About / Contact / 404 heroes are referenced in code but don't exist yet.
- Section 2 at the bottom is the **reusable product-angle prompt** for when you photograph real stock.

---

````text
You are generating image assets for "Guild Fashion Store", a hip-hop / streetwear store whose FIRST
OUTLET is on the 1st floor of Star Plaza Building, Kinnigoli, Karnataka, India. Work inside the
repository at C:\Users\laksh\Desktop\guild.

STYLE BIBLE (same as batch 01):
- Palette: near-black #0b0b0b, warm off-white #f3f1ec, signature red #c1121f, deep red #8a0b14,
  highlight red #ff2a3a. Warm concrete greys and raw wood are allowed in photographic backdrops.
- Mood: streetwear studio. Raw concrete, industrial track lights, one red neon accent, warm pools of
  light on a polished floor. Confident, a little cinematic. Never clinical, never beige-corporate.
- The Guild Spider mascot (red-and-black vinyl-toy spider, large glossy eyes, red hourglass on
  abdomen) appears ONLY where a prompt says so. Reference existing renders in
  web/public/images/mascot/ to keep it identical.
- The GUILD wordmark exists at web/public/images/brand/logo-wordmark.png — if a prompt asks for it,
  composite that file; don't redraw it.
- No people. No text unless asked. No watermarks. Photoreal unless the prompt says "illustrated".

For each item: generate at the exact size, save to the exact path (create folders), overwrite if
present. When done, print a table of id | path | size | status.

================================================================================================
SECTION 1 — STAGE BACKDROPS (the hanging-rail home screen)
================================================================================================
The rail in code is positioned so the garments' hanger hooks sit on a horizontal rod. For each
backdrop the rod MUST be at the exact vertical position given, spanning the central ~70% of the
width, so the same CSS works for all three. Keep the area BELOW the rod (where garments hang)
visually quiet — plain wall, soft light — so cutouts read clearly. Put the interesting details
(posters, speaker stack, neon, plants, rack of hangers) in the outer 15% left/right and above the rod.

id: stage-01
path: web/public/images/stage/stage-desktop.jpg
size: 1920x1080
prompt: Photoreal interior of a streetwear studio shop. Raw concrete back wall with subtle texture,
exposed ceiling with black track lights casting four warm pools onto the wall. A single polished
chrome clothing rod hangs from two thin cables, spanning x 15%–85% of the frame, centred exactly at
y = 38% of the height. Floor is polished dark concrete reflecting the lights. Far left: a black
speaker stack and a framed black-and-red poster reading "GOOD CLOTHES GOOD PEOPLE" in heavy uppercase
(this is the ONLY allowed text). Far right: a vertical red neon tube, a black metal stool, a tall
plant in a black pot. Wall below the rod is empty. No clothes on the rod. No people.

id: stage-02
path: web/public/images/stage/stage-tablet.jpg
size: 1536x1024
prompt: Same room, same lighting and props as stage-01, re-framed for 3:2. Rod spans x 12%–88%,
centred at y = 37%. Nothing on the rod. Wall below rod empty.

id: stage-03
path: web/public/images/stage/stage-mobile.jpg
size: 1080x1920
prompt: Same room as stage-01, portrait crop for phones. We see the central wall section only:
rod spans the full width (x 0%–100%) centred at y = 36%. Two track lights visible at the top. Floor
occupies the bottom 30%. Props mostly cropped out except a sliver of red neon on the right edge.
Wall below rod empty. No clothes, no people.

id: stage-04
path: web/public/images/stage/stage-desktop-dim.jpg
size: 1920x1080
prompt: Identical composition to stage-01 but exposure pulled down ~1.5 stops and a cool shadow
cast; used behind the product-detail drawer so the garment pops. Keep the red neon visible.

================================================================================================
SECTION 2 — ONBOARDING (landscape twin for desktop)
================================================================================================
id: onboard-05
path: web/public/images/onboarding/room-bg-landscape.png
size: 1920x1080
prompt: Flat-illustrated (NOT photoreal; match web/public/images/onboarding/room-bg.png exactly in
style, palette and lighting) dim fitting-room interior, landscape. Clothing rail across the top
third with silhouettes of oversized tees and hoodies; a low bench; one red spotlight pool on the
floor at centre. Centre-bottom 40% of the frame stays uncluttered for UI. No spider, no text.

================================================================================================
SECTION 3 — PAGE HEROES
================================================================================================
id: about-01
path: web/public/images/about/storefront-hero.jpg
size: 2400x1000
prompt: Photoreal, dusk. Exterior of a two-storey small-town Indian commercial building ("Star Plaza"
style: concrete, tiled first-floor balcony, external staircase). On the FIRST FLOOR, a shopfront with
black fascia and the GUILD wordmark (composite the real file, off-white) glowing softly, a red neon
strip along the window edge, warm light spilling out onto the balcony. Ground floor shutters closed,
a parked scooter, a street lamp, a tree on the left. Tropical coastal-Karnataka vibe (coconut palm
silhouette far right). Cinematic, slight film grain. No people, no other text.

id: about-02
path: web/public/images/about/interior-rack.jpg
size: 1600x1200
prompt: Photoreal interior of the Guild shop. A packed rail of oversized tees, hoodies and overshirts
in black, off-white, olive and burgundy, viewed at a 3/4 angle. Concrete wall, warm track lighting,
a mirror on the right edge reflecting a red neon glow. No people, no text.

id: contact-01
path: web/public/images/contact/map-poster.png
size: 1200x1200
prompt: Illustrated (flat, matches mascot style) square poster: a stylised minimal street map in
charcoal lines on #0b0b0b, with a single red pin at the centre and the Guild Spider sitting on top
of the pin holding a tiny red flag. Thin off-white road lines, a few block shapes, no labels, no text.

id: ui-03
path: web/public/images/ui/404-web.png
size: 1600x900
prompt: Illustrated. A large, sparse spider web in thin off-white lines across a #0b0b0b background,
slightly torn in the middle. The Guild Spider dangles from one broken thread at centre, looking
sheepish (eyes half-closed, one leg scratching head). Transparent background (PNG).

id: ui-04
path: web/public/images/ui/empty-bag.png
size: 1024x1024
prompt: Illustrated. An open black shopping tote with a small red GUILD-style tag, empty, with the
Guild Spider peeking out of it with wide hopeful eyes. Transparent background.

id: ui-05
path: web/public/images/ui/og-shop.jpg
size: 1200x630
prompt: Social card for the /shop page. Left 60%: the GUILD wordmark (composite) in off-white over
#0b0b0b with a soft red radial glow top-left; beneath it the text "SHOP THE RAIL" in heavy uppercase
off-white, and smaller "FIRST OUTLET · KINNIGOLI" in red. Right 40%: three hanging garments
(black oversized tee, off-white hoodie, charcoal cargos) on red hangers, flat-illustrated. JPG.

================================================================================================
SECTION 4 — MASCOT ADDITIONS
================================================================================================
id: mascot-08
path: web/public/images/mascot/spider-measure.png
size: 1024x1024
prompt: The Guild Spider holding a yellow tailor's measuring tape stretched between two front legs,
squinting at it. Used on the size guide. Transparent background.

id: mascot-09
path: web/public/images/mascot/spider-bag.png
size: 1024x1024
prompt: The Guild Spider carrying a black shopping bag with a red tag over one shoulder (leg),
walking pose, happy. Used in the cart and order confirmation. Transparent background.

id: mascot-10
path: web/public/images/mascot/spider-sleep.png
size: 1024x1024
prompt: The Guild Spider curled up asleep on a tiny black cushion, little "z z z" in red (this is the
only allowed text). Used for "store closed" / out of hours states. Transparent background.
````

---

## SECTION 5 — Reusable prompt: real product → 4 angles

Not part of the paste above. Use this **per real item** once you've photographed it. Replace the
`{...}` fields and paste into Codex together with your photo.

````text
Attached is a photograph of a real garment sold by Guild Fashion Store: {NAME}, category {CATEGORY},
colour {COLOUR}. Produce FOUR studio cutouts of THIS EXACT garment — same fabric, colour, prints,
stitching, labels and proportions as the photo. Do not redesign it. Do not add logos that aren't there.

Shared rules:
- Garment hangs on a dark walnut wooden hanger with a thin chrome hook. The hook's top must touch
  the top edge of the canvas, centred horizontally, and the hook must be ~24px tall at 360px width
  scale (i.e. hook height = 6.7% of image width). This alignment is what makes it sit on the rail.
- Lighting: soft studio key from upper-left, gentle fill, slight warm tint. Natural fabric folds.
- Transparent background (PNG) for the first three, solid #0b0b0b for the fourth.
- Save to web/public/images/garments/ with the exact filenames below. Slug = {SLUG}.

1. {SLUG}-side.png   — 360x540. Pure side profile (90°), the garment seen edge-on, sleeves hanging
   forward. Narrow silhouette.
2. {SLUG}-front.png  — 360x540. Straight-on front view, symmetrical, chest centred.
3. {SLUG}-back.png   — 360x540. Straight-on back view.
4. {SLUG}-campaignFront.webp — 1024x1536, WEBP. High-detail front view, same hanger, on solid
   #0b0b0b. This is the product-page hero.

Print a table of filename | size | status when done.
````

After generating, add the item to `web/src/data/garments.ts` (or the Django admin once real stock
goes in) using the same slug, and the stage + shop pick it up automatically.
