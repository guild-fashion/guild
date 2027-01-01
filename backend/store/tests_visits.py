"""Every visitor, town and booking here is made up."""
import json
import uuid
from datetime import timedelta
from unittest import mock

from django.conf import settings
from django.core.cache import cache
from django.test import Client, TestCase, override_settings
from django.utils import timezone

from store import visits
from store.models import PreBooking, User, Visit, VisitEvent

URL = "/api/visits/"
DASHBOARD = "/admin/store/visit/"
SHOP = "https://shop.test"
PHONE = "Mozilla/5.0 (Linux; Android 15; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36"
INSTAGRAM = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 390.0"
LAPTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15"
PAGE = {"name": "page", "path": "/"}


@override_settings(
    CORS_ALLOWED_ORIGINS=[SHOP], FRONTEND_URL=SHOP,
    PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"],
    STORAGES={**settings.STORAGES, "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"}},
)
class Base(TestCase):
    def setUp(self):
        cache.clear()
        self.visit, self.visitor = str(uuid.uuid4()), str(uuid.uuid4())

    def send(self, *events, agent=PHONE, origin=SHOP, raw=None, **more):
        body = raw if raw is not None else json.dumps({"visit": self.visit, "events": list(events), **more})
        headers = {"User-Agent": agent, **({"Origin": origin} if origin else {})}
        return self.client.post(URL, body, content_type="text/plain;charset=UTF-8", headers=headers)

    def booking(self, **more):
        return PreBooking.objects.create(**{"drop": "sinful-white", "size": "L", "name": "Test Person", "phone": "9000000001", "fee": 500, **more})


class Recording(Base):
    def test_a_visit_is_kept_without_address_or_browser_details(self):
        self.assertEqual(self.send(PAGE, {"name": "size", "path": "/checkout", "size": "L"}, **{"from": {"referrer": "l.instagram.com"}}).status_code, 204)
        visit = Visit.objects.get()
        self.assertEqual((visit.source, visit.device, visit.system, visit.browser, visit.landing), ("Instagram", "Phone", "Android", "Chrome", "/"))
        self.assertEqual([(e.name, e.path, e.value) for e in visit.events.all()], [("page", "/", ""), ("size", "/checkout", "L")])
        self.assertIsNone(visit.visitor)
        kept = " ".join(str(v) for v in Visit.objects.values_list().get())
        self.assertNotIn("127.0.0.1", kept)
        self.assertNotIn("SM-S921B", kept)

    def test_where_they_came_from(self):
        for tag, referrer, agent, expected in (
            ("", "", PHONE, "Direct or unknown"), ("", "www.google.co.in", PHONE, "Google"), ("", "com.whatsapp", PHONE, "WhatsApp"),
            ("ig", "www.google.com", PHONE, "Instagram"), ("poster", "", PHONE, "Poster or QR code"), ("market-stall", "", PHONE, "market-stall"), ("", "", INSTAGRAM, "Instagram"),
            ("", "www.guildstore.online", PHONE, "Direct or unknown"), ("", "netflix.com", PHONE, "netflix.com"), ("", "t.co", PHONE, "X"),
        ):
            with self.subTest(tag=tag, referrer=referrer):
                self.assertEqual(visits.source_of(tag, referrer, agent), expected)
        self.assertEqual(visits.machine(INSTAGRAM), {"device": "Phone", "system": "iOS", "browser": "Inside Instagram"})
        self.assertEqual(visits.machine(LAPTOP), {"device": "Computer", "system": "Mac", "browser": "Safari"})

    def test_only_known_names_and_fields(self):
        refused = (
            [{"name": "typed", "path": "/"}], [{"name": "page", "path": "/", "text": "hello"}], [{"name": "page"}], ["page"],
            [{"name": "size", "path": "/checkout", "size": "XXL"}], [{"name": "page", "path": "/", "size": "L"}], [{"name": ["page"], "path": "/"}],
            [PAGE] * 21, "page",
        )
        for events in refused:
            with self.subTest(events=events):
                cache.clear()
                self.assertEqual(self.send(raw=json.dumps({"visit": self.visit, "events": events})).status_code, 400)
        for more in ({"email": "a@example.com"}, {"from": {"url": "x"}}, {"from": {"source": "Has Spaces"}}, {"visitor": "me"}, {"visit": None}, {"visit": 5},
                     {"place": {"city": "Mulki"}}, {"booking": "abc"}):
            with self.subTest(more=more):
                self.assertEqual(self.send(PAGE, **more).status_code, 400)
        for raw in ("", "[]", "no", "null", "[" * 3000):
            with self.subTest(raw=raw[:5]):
                self.assertEqual(self.send(raw=raw).status_code, 400)
        self.assertEqual(self.send(raw="x" * 5000).status_code, 413)
        self.assertFalse(Visit.objects.exists())

    def test_a_booking_address_is_never_written_down(self):
        self.send({"name": "page", "path": "/booking/the-secret-token"})
        self.assertEqual(VisitEvent.objects.get().path, "other")
        self.assertEqual(Visit.objects.get().landing, "other")

    def test_other_websites_and_robots_are_ignored(self):
        self.assertEqual(self.send(PAGE, origin="https://elsewhere.test").status_code, 403)
        self.assertEqual(self.send(PAGE, origin=None).status_code, 403)
        self.assertEqual(self.send(PAGE, agent="Mozilla/5.0 (compatible; Googlebot/2.1)").status_code, 204)
        self.assertFalse(Visit.objects.exists())

    def test_too_many_messages_are_refused(self):
        with mock.patch.object(visits.VisitorThrottle, "rate", "3/min"):
            self.assertEqual([self.send(PAGE).status_code for _ in range(4)], [204, 204, 204, 429])
        cache.clear()
        with mock.patch.object(visits.EveryoneThrottle, "rate", "2/min"):
            self.assertEqual([self.send(PAGE).status_code for _ in range(3)], [204, 204, 429])

    def test_one_visit_cannot_grow_forever(self):
        with mock.patch.object(visits, "MOST_PER_VISIT", 3):
            for _ in range(6):
                self.send(PAGE)
        self.assertEqual(VisitEvent.objects.count(), 3)

    def test_the_cover_alone_is_not_a_visit(self):
        self.send({"name": "cover", "path": "/"})
        self.assertEqual(visits.report()["visits"], 0)
        self.assertEqual(visits.report()["cover"][0], ("Shown", 1))
        self.send({"name": "cover_stay", "path": "/"}, PAGE)
        self.assertEqual(visits.report()["visits"], 1)


class Consent(Base):
    PLACE = {"city": "Mangaluru", "region": "KA", "country": "IN"}

    def test_yes_joins_visits_and_keeps_a_rough_place(self):
        self.send(PAGE)
        self.send(visitor=self.visitor, place=self.PLACE)
        visit = Visit.objects.get()
        self.assertEqual((str(visit.visitor), visit.city), (self.visitor, "Mangaluru"))
        self.assertIsNotNone(visit.agreed_at)

    def test_an_odd_place_is_left_out_and_the_visit_kept(self):
        self.assertEqual(self.send(PAGE, visitor=self.visitor, place={"city": "<b>", "region": 5}).status_code, 204)
        self.assertEqual(Visit.objects.get().city, "")

    def test_another_visitor_cannot_take_over_a_visit(self):
        self.send(PAGE, visitor=self.visitor)
        self.send(PAGE, visitor=str(uuid.uuid4()))
        self.send(PAGE)
        self.assertEqual(str(Visit.objects.get().visitor), self.visitor)
        self.assertEqual(VisitEvent.objects.count(), 1)

    def test_a_booking_is_joined_only_by_its_own_secret_after_a_yes(self):
        mine, other = self.booking(), self.booking(phone="9000000002")
        self.assertEqual(self.send(PAGE, booking=mine.token).status_code, 400)
        self.send(PAGE, visitor=self.visitor, booking="not-a-real-token")
        self.send({"name": "pay", "path": "/checkout"}, visitor=self.visitor, booking=mine.token)
        mine.refresh_from_db(), other.refresh_from_db()
        self.assertEqual(str(mine.visitor), self.visitor)
        self.assertIsNone(other.visitor)
        self.send(visitor=str(uuid.uuid4()), booking=mine.token)
        mine.refresh_from_db()
        self.assertEqual(str(mine.visitor), self.visitor)

    def test_no_deletes_everything_and_unjoins_the_booking(self):
        booking = self.booking()
        self.send(PAGE, visitor=self.visitor, booking=booking.token)
        first, self.visit = self.visit, str(uuid.uuid4())
        self.send(PAGE, visitor=self.visitor)
        self.assertEqual(self.send(raw=json.dumps({"visit": first, "forget": True})).status_code, 204)
        self.assertEqual(Visit.objects.count(), 2)  # without the visitor's own number, nothing goes
        self.send(raw=json.dumps({"visit": self.visit, "visitor": self.visitor, "forget": True}))
        self.assertEqual((Visit.objects.count(), VisitEvent.objects.count()), (0, 0))
        booking.refresh_from_db()
        self.assertIsNone(booking.visitor)

    def test_old_visits_are_deleted(self):
        booking = self.booking()
        self.send(PAGE, visitor=self.visitor, booking=booking.token)
        long_ago = timezone.now() - visits.KEEP - timedelta(days=1)
        Visit.objects.update(started_at=long_ago)
        PreBooking.objects.update(created_at=long_ago)
        cache.clear()
        self.visit = str(uuid.uuid4())
        self.send(PAGE)
        self.assertEqual(str(Visit.objects.get().pk), self.visit)
        booking.refresh_from_db()
        self.assertIsNone(booking.visitor)


class Dashboard(Base):
    def signed_in(self, **who):
        client = Client()
        client.force_login(User.objects.create_user(f"user{User.objects.count()}", password="long-test-pass-91", **who))
        return client

    def test_visitors_and_customers_are_refused(self):
        self.booking(name="Private Name")
        for who, client, code in (
            ("visitor", Client(), 302),
            ("customer", self.signed_in(role="customer"), 302),
            ("customer with the store owner role but no admin access", self.signed_in(role="admin"), 302),
            ("staff who is not owner or developer", self.signed_in(role="customer", is_staff=True), 403),
        ):
            with self.subTest(who=who):
                answer = client.get(DASHBOARD)
                self.assertEqual(answer.status_code, code)
                self.assertNotContains(answer, "Private Name", status_code=code)
                if code == 302:
                    self.assertIn("/admin/login/", answer.url)

    def test_the_api_only_takes_messages_and_never_shows_any(self):
        self.send(PAGE)
        for client in (Client(), self.signed_in(role="customer"), self.signed_in(role="admin", is_staff=True)):
            answer = client.get(URL)
            self.assertEqual(answer.status_code, 405)
        self.assertEqual(self.send(PAGE).content, b"")

    def test_staff_see_it_and_cannot_change_anything(self):
        self.send(PAGE, {"name": "size", "path": "/checkout", "size": "M"}, **{"from": {"source": "instagram", "campaign": "story-1"}})
        for who in ({"role": "admin", "is_staff": True}, {"role": "developer", "is_staff": True}, {"is_staff": True, "is_superuser": True}):
            client = self.signed_in(**who)
            for days in ("", "?days=1", "?days=30", "?days=90", "?days=junk"):
                with self.subTest(who=who, days=days):
                    self.assertContains(client.get(DASHBOARD + days), "story-1")
            self.assertContains(client.get("/admin/"), DASHBOARD)
            self.assertIn(client.get(f"{DASHBOARD}{self.visit}/change/").status_code, (302, 404))
            self.assertEqual(client.get(f"{DASHBOARD}add/").status_code, 404)

    def test_an_empty_shop_works(self):
        self.assertContains(self.signed_in(role="admin", is_staff=True).get(DASHBOARD), "Nobody at the moment")

    def test_a_name_from_outside_cannot_run_as_code(self):
        self.booking(name="<script>alert(1)</script>")
        self.assertNotContains(self.signed_in(role="admin", is_staff=True).get(DASHBOARD), "<script>alert")

    def test_the_funnel_and_the_journey(self):
        booking = self.booking()
        shirt, checkout = ({"name": "page", "path": p} for p in (visits.SHIRT, "/checkout"))
        self.send(PAGE, shirt, checkout, visitor=self.visitor)
        self.send({"name": "pay", "path": "/checkout"}, visitor=self.visitor, booking=booking.token)
        self.send({"name": "paid", "path": "/booking"}, visitor=self.visitor)
        PreBooking.objects.update(fee_paid=True)
        for events in ([PAGE], [shirt], [PAGE, checkout]):
            self.visit = str(uuid.uuid4())
            self.send(*events)
        seen = visits.report(7)
        self.assertEqual([r["count"] for r in seen["funnel"]], [4, 3, 2, 1, 1])
        self.assertEqual([r.get("lost") for r in seen["funnel"]], [None, 1, 1, 1, 0])
        self.assertEqual((seen["visits"], seen["people"], seen["agreed"], seen["paid"], seen["home"], seen["live"]), (4, 4, 1, 1, 3, 4))
        self.assertEqual(sum(c["count"] for c in seen["chart"]["columns"]), 4)
        self.assertEqual(sum(c["count"] for c in visits.report(1)["chart"]["columns"]), 4)
        journey = [s["text"] for s in seen["bookings"][0]["visits"][0]["steps"]]
        self.assertEqual(journey, ["Opened Home", "Opened Sinful White", "Opened Checkout", "Started paying", "Paid the booking fee"])
