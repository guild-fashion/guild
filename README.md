# Guild Fashion Store

Hip-hop and streetwear fashion. First outlet: 1st Floor, Star Plaza Building, Kinnigoli, Karnataka 574150.

This repo holds the full online presence:

| Folder | What | Stack |
|---|---|---|
| `web/` | Customer website (home stage, shop, product pages, about, contact, policies) | Next.js 16, TypeScript, Tailwind v4, Framer Motion |
| `backend/` | REST API: catalogue, cart, orders, Razorpay payments, Shiprocket shipping, OTP checkout, returns | Django 6, DRF, dj-rest-auth |
| `docs/` | Google Business Profile kit, image-generation prompt batches | Markdown |

`Claude_x_OpenCode.md` is the running work log shared between AI coding sessions. Read its **Current State** section first.

## Run locally

```bash
# Backend (first time)
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt     # Windows
cp .env.example .env                                         # then edit
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py seed_demo                     # demo catalogue
.venv\Scripts\python manage.py runserver 127.0.0.1:8000

# Frontend
cd web
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The frontend reads the API at `NEXT_PUBLIC_API_URL`; if the API is unreachable it falls back to bundled demo garments so the site still renders.

## Deploy

- **web/** → Vercel. Root directory `web`. Set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_MEDIA_URL`, `NEXT_PUBLIC_STORE_PHONE`.
- **backend/** → any Python host with Postgres (Railway, Render, Fly). Set every variable in `backend/.env.example`; `DEBUG=false` requires `SECRET_KEY`. Add the Vercel domain to `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`.

## Images

Brand, mascot and stage art are generated from the prompt files in `docs/image-prompts/`. Each batch lists exact output paths and sizes. Product photos should be real; `batch-02` Section 5 has the prompt that turns one product photo into the four angle cutouts the stage uses.
