# Image Batch 01 — Brand foundation + spider mascot

**Status:** awaiting generation
**Paste everything inside the fenced block below into Codex as a single message.**
After it finishes, come back and I'll wire the files in. If an image comes out off-brand, tell me which
`id` and I'll rewrite that one prompt.

Before pasting: drop the existing logo into `web/public/images/brand/logo-source.png` so Codex can
match the wordmark style (optional but strongly recommended — otherwise it will invent a new logo).

---

````text
You are generating brand image assets for "Guild Fashion Store", a hip-hop / streetwear clothing
store in Kinnigoli, Karnataka, India. Work inside the repository at C:\Users\laksh\Desktop\guild.

STYLE BIBLE (apply to every image unless a prompt overrides it):
- Palette: near-black #0b0b0b, warm off-white #f3f1ec, signature red #c1121f, deep red #8a0b14,
  hot red highlight #ff2a3a. No other hues. No gradients to purple/blue/orange.
- Mood: streetwear poster, bold, confident, a little playful. Heavy ink, crisp edges, high contrast.
- Mascot: a stylised red-and-black spider named "Guild Spider". Sleek, rounded, friendly-but-cool,
  two large glossy eyes with white specular highlights, a red hourglass mark on the abdomen, eight
  slim legs with subtle red joints, a thin matte-black body with soft red rim light. Think a cross
  between a vinyl toy and a graffiti sticker. NOT realistic, NOT hairy, NOT scary. Same character
  in every image.
- Always render on a transparent background when the filename says `.png` unless told otherwise.
- No text in any image unless the prompt explicitly asks for text.
- No watermarks, no signatures, no stock-photo artefacts.

If a file `web/public/images/brand/logo-source.png` exists, open it and match the wordmark style,
letterforms and proportions for every "wordmark" asset below. If it doesn't exist, design a heavy
condensed uppercase wordmark "GUILD" in the style of Anton/Impact with a slight forward lean.

For each item: generate the image at the exact size, then save it to the exact path (create folders
if missing). Overwrite if present. When done, print a table of id | path | size | status.

ITEMS:

id: brand-01
path: web/public/images/brand/logo-wordmark.png
size: 1600x520
prompt: The "GUILD" wordmark in off-white #f3f1ec on a fully transparent background. Heavy condensed
uppercase letters. A tiny Guild Spider (about the height of one letter's crossbar) hangs from a single
thin red silk thread off the bottom-right corner of the final "D". Clean vector look, no texture.

id: brand-02
path: web/public/images/brand/logo-wordmark-dark.png
size: 1600x520
prompt: Identical to brand-01 but the letters are near-black #0b0b0b, for use on light surfaces.
Spider stays red and black. Transparent background.

id: brand-03
path: web/public/images/brand/logo-square.png
size: 1024x1024
prompt: Square brand mark: a bold off-white "G" filling most of the frame, with the Guild Spider
sitting inside the counter (the hole) of the G, legs gripping the inner curve. Solid #0b0b0b
background (NOT transparent). Flat vector style.

id: brand-04
path: web/public/images/brand/icon-512.png
size: 512x512
prompt: Same composition as brand-03, solid #0b0b0b background, simplified for small sizes: thicker
strokes, fewer leg details.

id: brand-05
path: web/public/images/brand/icon-512-maskable.png
size: 512x512
prompt: Same as brand-04 but the artwork occupies only the central 80% (safe zone for Android
maskable icons), surrounded by solid #0b0b0b.

id: brand-06
path: web/public/images/brand/icon-192.png
size: 192x192
prompt: Downscaled version of brand-04 with the same composition and solid #0b0b0b background.

id: brand-07
path: web/public/images/brand/apple-touch-icon.png
size: 180x180
prompt: Same as brand-04 at 180x180, solid #0b0b0b background, no rounded corners (iOS applies
its own mask).

id: brand-08
path: web/public/images/brand/favicon-32.png
size: 32x32
prompt: Ultra-simplified favicon: a red #c1121f spider silhouette (body + 8 legs as thick strokes)
centred on solid #0b0b0b. Must read clearly at 16px.

id: brand-09
path: web/public/images/brand/og-default.jpg
size: 1200x630
prompt: Social share card. Solid #0b0b0b background with a subtle radial red glow in the upper third.
Left two-thirds: the "GUILD" wordmark large in off-white, below it the smaller text
"STREETWEAR · KINNIGOLI" in off-white tracking-wide uppercase. Right third: the Guild Spider,
large, descending on a thread from the top edge, looking toward the text. JPG, high quality,
no transparency.

id: mascot-01
path: web/public/images/mascot/spider-hang.png
size: 1024x1536
prompt: The Guild Spider hanging motionless from a single thin red silk thread that runs from the
very top edge of the canvas down to the spider in the lower-middle. Legs relaxed, slightly curled.
Front-facing, eyes looking at the viewer. Transparent background. This is the hero pose for the
onboarding animation — the thread must be perfectly vertical and centred so it can be extended in CSS.

id: mascot-02
path: web/public/images/mascot/spider-idle.png
size: 1024x1024
prompt: The Guild Spider standing on an invisible surface, three-quarter view, relaxed, no thread.
Transparent background. Default state for the in-page mascot.

id: mascot-03
path: web/public/images/mascot/spider-excited.png
size: 1024x1024
prompt: The Guild Spider mid-hop, front legs raised like a cheer, eyes wide and sparkling, small
red motion lines behind it. Transparent background. Shown when a customer adds an item to the cart.

id: mascot-04
path: web/public/images/mascot/spider-think.png
size: 1024x1024
prompt: The Guild Spider with one front leg touching its chin, eyes looking up-left, a tiny red
thought-bubble outline above its head (empty, no text). Transparent background. Shown while
suggestions load.

id: mascot-05
path: web/public/images/mascot/spider-point.png
size: 1024x1024
prompt: The Guild Spider pointing to the viewer's right with one extended front leg, confident
expression, slight smile in the eyes. Transparent background. Used beside the "pairs well with"
suggestion strip.

id: mascot-06
path: web/public/images/mascot/spider-wave.png
size: 1024x1024
prompt: The Guild Spider waving one front leg, friendly, slight head tilt. Transparent background.
Used on first visit greeting and on the contact page.

id: mascot-07
path: web/public/images/mascot/spider-peek.png
size: 1024x512
prompt: Only the top half of the Guild Spider's head and eyes and the tips of two legs, peeking up
over an invisible edge at the bottom of the canvas (the rest is cut off below the frame).
Transparent background. Used peeking over the bottom nav / cart drawer.

id: ui-01
path: web/public/images/ui/web-texture.png
size: 2048x2048
prompt: A very subtle, sparse spider-web line pattern in #232323 on a fully transparent background.
Thin lines, large gaps, seamless tileable. Should be nearly invisible — a texture, not a graphic.

id: ui-02
path: web/public/images/ui/placeholder-product.png
size: 1200x1500
prompt: Product image placeholder. Solid #161616 background with a centred faint outline of a
hanging t-shirt on a hanger in #232323, and the small Guild Spider in red sitting on the hanger
hook. Portrait 4:5. No text.

id: onboard-01
path: web/public/images/onboarding/room-bg.png
size: 1080x1920
prompt: Portrait mobile background for the onboarding reveal. A dim, moody, stylised fitting-room /
closet interior in near-black and charcoal: a clothing rail across the top third with the
silhouettes of hanging oversized shirts and hoodies, a low bench, a single warm-red spotlight pool
on the floor at the centre. Flat illustrated style matching the mascot. No people, no spider, no
text. Centre bottom area must stay uncluttered (UI sits there).

id: onboard-02
path: web/public/images/onboarding/hanging-shirt.png
size: 800x1000
prompt: A single oversized black t-shirt on a thin red hanger, flat illustrated style, slight
sway angle. Transparent background. Used as a floating element in the onboarding scene.

id: onboard-03
path: web/public/images/onboarding/hanging-pants.png
size: 800x1000
prompt: A pair of charcoal cargo pants folded over a thin red hanger, flat illustrated style.
Transparent background. Used as a floating element in the onboarding scene.

id: onboard-04
path: web/public/images/onboarding/hanging-hoodie.png
size: 800x1000
prompt: An oversized off-white hoodie on a thin red hanger with a small red spider logo on the
chest, flat illustrated style. Transparent background. Used as a floating element in the
onboarding scene.
````

---

## After generation — what I'll do with each file

| Path | Used by |
|---|---|
| `brand/logo-wordmark*.png` | Header, home hero, footer |
| `brand/logo-square.png`, `icon-*.png`, `apple-touch-icon.png`, `favicon-32.png` | `manifest.ts`, `layout.tsx` icons |
| `brand/og-default.jpg` | Default Open Graph / Twitter card |
| `mascot/spider-hang.png` | Onboarding: falls from logo on thread |
| `mascot/spider-excited.png`, `spider-point.png`, `spider-think.png` | Add-to-cart mascot moment + suggestion strip |
| `mascot/spider-idle.png`, `spider-wave.png`, `spider-peek.png` | Ambient mascot states |
| `ui/web-texture.png` | Subtle page background |
| `ui/placeholder-product.png` | Fallback when a product has no photo |
| `onboarding/*.png` | Parallax layers in the onboarding "room reveal" |
