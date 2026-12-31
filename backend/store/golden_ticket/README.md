# Golden Ticket: the server half

The website half is `web/src/app/golden-ticket/`. Vercel builds only `web/` and Render builds
only `backend/`, so one folder for both would be missing from one of the builds.

| File | What it does |
|---|---|
| `models.py` | the customer list and how a number is given |
| `views.py` | `/api/golden-ticket/`, and the limit on how often someone can ask |
| `draw.py` | `/api/golden-ticket/draw/`: the live-draw list, winner setup and fixed winner |
| `phone.py` | reads an Indian mobile number however it is typed |
| `importer.py` | adds customers from a CSV |
| `admin.py`, `templates/` | the list and upload pages in the admin |
| `tests.py` | `python manage.py test store.golden_ticket` |

## What stays outside, and why

- `store/migrations/0028_goldenticket.py`: Django reads migrations only from there. Never move or edit it.
- One line each in `store/models.py`, `store/admin.py` and `store/urls.py`, and the template folder
  in `backend_project/settings.py`, so Django finds this folder.

`store/prebooking.py` (bookings) uses `phone.py` and the limits in `views.py`. When the giveaway
is over, move those two out before deleting anything here.

Never put real ticket numbers or phone numbers in this folder: the repository is public.
