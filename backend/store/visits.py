"""
Visits to the website, for the founder's own dashboard (Admin > Visits).

POST /api/visits/  the website says what happened in a visit -> 204

Three kinds of visitor:
- Said yes: a random number is kept on their device, so their visits join up. We also
  keep a rough city, and if they pre-book, that booking shows how they got there.
- Not answered yet: a number that only lives in the open page. Nothing is stored on the
  device, no city, and it can never be joined to a booking.
- Said no: nothing is sent. What was already recorded is deleted ("forget").

Never kept: IP addresses, full browser details, anything typed, whole web addresses.
Everything here is deleted after KEEP. The privacy page promises all of this, so
change web/src/app/(site)/policies/privacy/page.tsx together with it.
"""

import hashlib
import json
import re
import uuid
from collections import defaultdict
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.db.models import Count, Exists, Max, OuterRef, Q
from django.db.models.functions import TruncDate, TruncHour
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from .models import PreBooking, Visit, VisitEvent

KEEP = timedelta(days=180)
LIVE = timedelta(minutes=2)  # the website says "still here" every 45 seconds
MOST_BYTES = 4000
MOST_EVENTS = 20  # in one message
MOST_PER_VISIT = 300
INDIA = ZoneInfo("Asia/Kolkata")

PAGES = {
    "/": "Home", "/shop": "The seven", "/checkout": "Checkout", "/booking": "Their booking", "/about": "About",
    "/contact": "Contact", "/faq": "FAQ", "/size-guide": "Size guide", "/policies/privacy": "Privacy",
    "/policies/terms": "Terms", "/policies/shipping": "Shipping", "/policies/returns": "Returns",
    "/products/sinful-white": "Sinful White", "other": "Another page",
}
SHIRT = "/products/sinful-white"
SIZES = ("M", "L", "XL")
NAMES = dict(VisitEvent.NAMES)


# --- What the website sends ---------------------------------------------------

class Refused(Exception):
    """The message is not one our website would send."""


def address_of(request) -> str:
    """Only used to limit requests. Cloudflare, in front of Render, sets the first one itself."""
    return request.headers.get("CF-Connecting-IP") or request.META.get("REMOTE_ADDR", "")


class VisitorThrottle(SimpleRateThrottle):
    """Generous, because one Indian mobile network address can be many phones."""
    scope = "visits"
    rate = "120/min"

    def get_cache_key(self, request, view):
        return f"visits-{hashlib.sha256((settings.SECRET_KEY + address_of(request)).encode()).hexdigest()[:24]}"


class EveryoneThrottle(SimpleRateThrottle):
    """So a flood from many addresses cannot fill the database or crowd out bookings."""
    scope = "visits-everyone"
    rate = "1500/min"

    def get_cache_key(self, request, view):
        return "visits-everyone"


def only(data, *fields) -> dict:
    if not isinstance(data, dict) or set(data) - set(fields):
        raise Refused
    return data


def text(value, longest, pattern) -> str:
    """A short label, or '' when there is none."""
    if value is None or value == "":
        return ""
    if not isinstance(value, str) or len(value) > longest or not re.fullmatch(pattern, value):
        raise Refused
    return value


def number(value):
    try:
        return uuid.UUID(value) if value is not None else None
    except (ValueError, AttributeError, TypeError) as error:
        raise Refused from error


def event(data) -> dict:
    data = only(data, "name", "path", "size")
    name, path, size = data.get("name"), data.get("path"), data.get("size", "")
    if not isinstance(name, str) or name not in NAMES or not isinstance(path, str):
        raise Refused
    if size not in (SIZES if name == VisitEvent.SIZE else ("",)):
        raise Refused
    # A booking's address holds its secret, so only known pages are ever written down.
    return {"name": name, "path": path if path in PAGES else "other", "value": size}


KNOWN_SOURCES = (
    (r"instagram|^ig$", "Instagram"), (r"whatsapp|^wa(\.me)?$", "WhatsApp"), (r"facebook|messenger|^fb(\.me|\.com)?$", "Facebook"),
    (r"google", "Google"), (r"youtu\.?be", "YouTube"), (r"^t\.co$|twitter|(^|\.)x\.com$|^x$", "X"), (r"snapchat", "Snapchat"),
    (r"bing\.", "Bing"), (r"duckduckgo", "DuckDuckGo"), (r"chatgpt|openai", "ChatGPT"), (r"^poster$", "Poster or QR code"),
)
APPS = (("Instagram", "Instagram"), ("FBAN|FBAV|FB_IAB|Messenger", "Facebook"), ("WhatsApp", "WhatsApp"), ("Snapchat", "Snapchat"))
DIRECT = "Direct or unknown"


def source_of(tag, referrer, agent) -> str:
    for given in (tag, referrer):
        if given and not given.endswith("guildstore.online"):
            return next((label for pattern, label in KNOWN_SOURCES if re.search(pattern, given)), given)
    return next((label for pattern, label in APPS if re.search(pattern, agent)), DIRECT)


def first(agent, choices, otherwise) -> str:
    return next((label for pattern, label in choices if re.search(pattern, agent)), otherwise)


def machine(agent) -> dict:
    """Phone or computer, and which browser. The full browser details are not kept."""
    return {
        "device": first(agent, (("iPad|Tablet", "Tablet"), ("Mobi|iPhone", "Phone"), ("Android", "Tablet")), "Computer"),
        "system": first(agent, (("iPhone|iPad", "iOS"), ("Android", "Android"), ("Windows", "Windows"), ("Mac OS", "Mac"), ("Linux|CrOS", "Linux")), "Other"),
        "browser": first(agent, (
            *((pattern, f"Inside {label}") for pattern, label in APPS),
            ("SamsungBrowser", "Samsung Internet"), ("Edg", "Edge"), ("OPR|Opera", "Opera"), ("FxiOS|Firefox", "Firefox"),
            ("CriOS|Chrome", "Chrome"), ("Safari", "Safari"),
        ), "Other"),
    }


ROBOT = re.compile(r"bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|python|curl", re.I)
LABEL = r"[a-z0-9][a-z0-9._-]*"
PLACE = r"[^\W\d_][\w .,'’()-]*"


def record(data, agent):
    data = only(data, "visit", "visitor", "from", "place", "events", "booking", "forget")
    visit_id, visitor = number(data.get("visit")), number(data.get("visitor"))
    if visit_id is None:
        raise Refused
    if data.get("forget") is True:
        return forget(visit_id, visitor)

    came = only(data.get("from") or {}, "source", "campaign", "referrer")
    tag, campaign, referrer = (text(came.get(k), n, LABEL) for k, n in (("source", 40), ("campaign", 40), ("referrer", 100)))
    place = only(data.get("place") or {}, "city", "region", "country")
    # A town with odd letters in it is left out, not a reason to lose the visit.
    place = {k: v for k, v in place.items() if isinstance(v, str) and len(v) <= 80 and re.fullmatch(PLACE, v)}
    token = text(data.get("booking"), 43, r"[\w-]+")
    if (place or token) and visitor is None:
        raise Refused  # only after a yes
    events = data.get("events", [])
    if not isinstance(events, list) or len(events) > MOST_EVENTS:
        raise Refused
    events = [event(e) for e in events]

    now = timezone.now()
    with transaction.atomic():
        visit, _ = Visit.objects.get_or_create(pk=visit_id, defaults={
            "started_at": now, "seen_at": now, "campaign": campaign, "source": source_of(tag, referrer, agent), **machine(agent),
        })
        if visit.visitor and visit.visitor != visitor:
            return
        if visitor and not visit.visitor:
            visit.visitor, visit.agreed_at = visitor, now
        for field, value in place.items():
            setattr(visit, field, value)
        visit.seen_at = now
        # Counted as a visit from the first page seen. The "Open in my browser" cover alone is not one.
        visit.landing = visit.landing or next((e["path"] for e in events if e["name"] == VisitEvent.PAGE), "")
        visit.save()
        if events and visit.events.count() < MOST_PER_VISIT:
            VisitEvent.objects.bulk_create(VisitEvent(visit=visit, at=now, **e) for e in events)
        if token:
            # Having the booking's secret is the proof that this visitor made it. The secret is not kept here.
            PreBooking.objects.filter(token=token, visitor=None).update(visitor=visitor)


def forget(visit_id, visitor=None):
    wanted = Q(pk=visit_id, visitor=None)
    if visitor:
        wanted |= Q(visitor=visitor)
        PreBooking.objects.filter(visitor=visitor).update(visitor=None)
    Visit.objects.filter(wanted).delete()


def delete_old():
    """At most once a day per server process, when someone visits or the dashboard is opened."""
    if cache.add("visits-delete-old", 1, 86400):
        Visit.objects.filter(started_at__lt=timezone.now() - KEEP).delete()
        # The number means nothing once its visits are gone, so it goes too.
        PreBooking.objects.exclude(visitor=None).filter(created_at__lt=timezone.now() - KEEP).exclude(
            visitor__in=Visit.objects.exclude(visitor=None).values("visitor")).update(visitor=None)


class VisitsView(APIView):
    """Open to the website only. The page never waits for the answer, so there is nothing in it."""
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [VisitorThrottle, EveryoneThrottle]

    def post(self, request):
        if request.headers.get("Origin") not in settings.CORS_ALLOWED_ORIGINS:
            return Response(status=403)
        raw = request._request.read(MOST_BYTES + 1)
        if len(raw) > MOST_BYTES:
            return Response(status=413)
        agent = request.headers.get("User-Agent", "")
        if not agent or ROBOT.search(agent):
            return Response(status=204)
        try:
            record(json.loads(raw), agent)
        except (Refused, ValueError, RecursionError):
            return Response(status=400)
        delete_old()
        return Response(status=204)


# --- What the founder sees ----------------------------------------------------

RANGES = ((1, "Today"), (7, "7 days"), (30, "30 days"), (90, "90 days"))


def has(name, **more):
    return Exists(VisitEvent.objects.filter(visit=OuterRef("pk"), name=name, **more))


def bars(rows, total=None) -> list[dict]:
    """[(label, count)] with each one's share of all, and its bar next to the biggest."""
    rows = [(label, count) for label, count in rows if label]
    biggest = max((count for _, count in rows), default=0)
    total = sum(count for _, count in rows) if total is None else total
    return [{"label": label, "count": count, "width": round(100 * count / biggest, 1) if biggest else 0,
             "share": round(100 * count / total) if total else 0} for label, count in rows]


def top(visits, field, most=8):
    return bars(visits.exclude(**{field: ""}).order_by().values_list(field).annotate(n=Count("pk")).order_by("-n", field)[:most],
                visits.exclude(**{field: ""}).count())


def how_long(visit) -> str:
    seconds = int((visit.seen_at - visit.started_at).total_seconds())
    return f"{seconds} sec" if seconds < 60 else f"{seconds // 60} min"


def story(visit) -> dict:
    return {
        "visit": visit,
        "place": ", ".join(filter(None, (visit.city, visit.region))),
        "landing": PAGES.get(visit.landing, ""),
        "long": how_long(visit),
        "steps": [{
            "at": e.at,
            "text": f"Opened {PAGES.get(e.path, e.path)}" if e.name == VisitEvent.PAGE
            else f"Chose size {e.value}" if e.name == VisitEvent.SIZE else NAMES[e.name],
        } for e in visit.events.all()],
    }


def over_time(visits, start, days):
    """One column per day, or per hour for today. India time."""
    step, cut = (timedelta(hours=1), TruncHour) if days == 1 else (timedelta(days=1), TruncDate)
    counts = dict(visits.order_by().annotate(slot=cut("started_at", tzinfo=INDIA)).values_list("slot").annotate(Count("pk")))
    slots = [start + step * i for i in range(24 if days == 1 else days)]
    numbers = [counts.get(s if days == 1 else s.date(), 0) for s in slots]
    tall = max(numbers, default=0)
    scale = next(n for p in range(9) for n in (4 * 10**p, 10 * 10**p, 20 * 10**p) if n >= tall)
    label = (lambda s: f"{s:%-I %p}") if days == 1 else (lambda s: f"{s:%-d %b}")
    return {
        "columns": [{"label": label(s), "count": n, "height": round(100 * n / scale, 1)} for s, n in zip(slots, numbers)],
        "ticks": [scale, scale // 2, 0], "first": label(slots[0]), "last": label(slots[-1]),
    }


def report(days=7) -> dict:
    now = timezone.now()
    start = datetime.combine(now.astimezone(INDIA).date() - timedelta(days=days - 1), time.min, INDIA)
    everything = Visit.objects.filter(started_at__gte=start)
    visits = everything.exclude(landing="")
    total = visits.count()
    before = Visit.objects.exclude(landing="").filter(started_at__gte=start - timedelta(days=days), started_at__lt=now - timedelta(days=days)).count()

    agreed = visits.exclude(visitor=None)
    people = agreed.order_by().values("visitor").distinct().count()
    came_back = Visit.objects.exclude(landing="").filter(visitor__in=agreed.values("visitor")).order_by().values("visitor").annotate(n=Count("pk")).filter(n__gt=1).count()

    steps = visits.annotate(
        paid=has(VisitEvent.PAID), pay=has(VisitEvent.PAY), checkout=has(VisitEvent.PAGE, path="/checkout"),
        shirt=has(VisitEvent.PAGE, path=SHIRT), home=has(VisitEvent.PAGE, path="/"),
    )
    far = [Q(paid=True)]
    for step in ("pay", "checkout", "shirt"):
        far.append(far[-1] | Q(**{step: True}))
    reached = steps.aggregate(opened_home=Count("pk", filter=Q(home=True)), **{f"s{i}": Count("pk", filter=q) for i, q in enumerate(far)})
    funnel = bars([("Came to the site", total), ("Saw the shirt page", reached["s3"]), ("Opened checkout", reached["s2"]),
                   ("Started paying", reached["s1"]), ("Paid", reached["s0"])], total)
    for earlier, later in zip(funnel, funnel[1:]):
        gone = earlier["count"] - later["count"]
        later["lost"], later["lost_share"] = gone, round(100 * gone / earlier["count"]) if earlier["count"] else 0

    events = VisitEvent.objects.filter(visit__in=everything)
    did = dict(events.order_by().values_list("name").annotate(Count("visit", distinct=True)))
    chosen = dict(events.filter(name=VisitEvent.SIZE).order_by().values_list("value").annotate(Count("visit", distinct=True)))
    bookings = PreBooking.objects.filter(created_at__gte=start)
    paid = dict(bookings.filter(fee_paid=True).order_by().values_list("size").annotate(Count("pk")))

    recent = list(visits.order_by("-seen_at").prefetch_related("events")[:40])
    bookings = list(bookings.order_by("-created_at")[:60])
    theirs = defaultdict(list)
    for visit in Visit.objects.filter(visitor__in={b.visitor for b in bookings if b.visitor}).order_by("started_at").prefetch_related("events"):
        theirs[visit.visitor].append(story(visit))

    live = Visit.objects.exclude(landing="").filter(seen_at__gte=now - LIVE)
    where = VisitEvent.objects.filter(pk__in=VisitEvent.objects.filter(visit__in=live, name=VisitEvent.PAGE).order_by().values("visit").annotate(last=Max("pk")).values("last"))

    return {
        "now": now.astimezone(INDIA), "days": days, "ranges": RANGES,
        "live": live.count(),
        "live_pages": [{"label": PAGES.get(p, p), "count": n} for p, n in where.order_by().values_list("path").annotate(n=Count("pk")).order_by("-n")],
        "visits": total, "change": round(100 * (total - before) / before) if before else None,
        "people": people + total - agreed.count(), "came_back": came_back, "agreed": agreed.count(),
        "agreed_share": round(100 * agreed.count() / total) if total else 0,
        "paid": sum(paid.values()), "home": reached["opened_home"],
        "chart": over_time(visits, start, days), "funnel": funnel,
        "groups": [
            ("Where they came from", top(visits, "source"), "Direct or unknown: the app did not say. Links you make below always say."),
            ("Campaign links", top(visits, "campaign"), ""),
            ("Pages", bars([(PAGES.get(p, p), n) for p, n in events.filter(name=VisitEvent.PAGE).order_by().values_list("path").annotate(
                n=Count("visit", distinct=True)).order_by("-n")[:10]], total), "Share of visits that opened it."),
            ("Towns", top(visits, "city"), "Rough, and only from people who said yes."),
            ("Phone or computer", top(visits, "device"), ""),
            ("System", top(visits, "system"), ""),
            ("Browser", top(visits, "browser"), ""),
        ],
        "sizes": [{"label": s, "chosen": chosen.get(s, 0), "paid": paid.get(s, 0)} for s in SIZES],
        "film": [(label, did.get(name, 0)) for name, label in (
            (VisitEvent.FILM, "Started"), (VisitEvent.FILM_END, "Watched to the end"), (VisitEvent.FILM_SKIP, "Skipped"), (VisitEvent.FILM_FAIL, "Did not play"))],
        "cover": [(label, did.get(name, 0)) for name, label in (
            (VisitEvent.COVER, "Shown"), (VisitEvent.COVER_LEAVE, "Tapped Open in my browser"), (VisitEvent.COVER_STAY, "Stayed in the app"))],
        "bookings": [{"booking": b, "visits": theirs.get(b.visitor, [])} for b in bookings],
        "recent": [story(v) for v in recent],
        "keep_days": KEEP.days,
    }
