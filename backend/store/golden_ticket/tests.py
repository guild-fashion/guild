"""All phone numbers here are made up."""
import json
from concurrent.futures import ThreadPoolExecutor
from unittest import mock, skipUnless

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, connection
from django.test import Client, TestCase, TransactionTestCase, override_settings
from django.urls import reverse

from store.golden_ticket.importer import import_customers
from store.golden_ticket.models import GoldenTicket
from store.golden_ticket.phone import normalise_phone
from store.models import User

URL = "/api/golden-ticket/"


def ask(phone, client=None, **extra):
    return (client or Client()).post(URL, json.dumps({"phone": phone}), content_type="application/json", **extra)


class NormaliseTests(TestCase):
    def test_same_phone_however_it_is_typed(self):
        for raw in ("9000000001", "+919000000001", "+91 90000 00001", "09000000001", "919000000001",
                    "0091 90000-00001", "+91 (0) 9000000001", " 90000 00001 ", "९०००००० ००१"):
            self.assertEqual(normalise_phone(raw), "9000000001", raw)

    def test_number_that_itself_starts_with_91(self):
        self.assertEqual(normalise_phone("9100000001"), "9100000001")
        self.assertEqual(normalise_phone("+91 9100000001"), "9100000001")

    def test_rejects_what_is_not_an_indian_mobile(self):
        for raw in ("", "12345", "900000000", "90000000011", "1234567890", "+1 9000000001",
                    "abc9000000001", None, 9000000001, ["9000000001"], "9" * 500):
            self.assertIsNone(normalise_phone(raw), raw)


class TicketApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.ticket = GoldenTicket.objects.create(phone="9000000001", name="Test Person")

    def test_repeat_entry_always_gives_the_same_number(self):
        for raw in ("9000000001", "+91 90000 00001", "09000000001"):
            response = ask(raw)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json(), {"ticket_number": self.ticket.number})

    def test_first_view_is_recorded_once(self):
        ask("9000000001")
        self.ticket.refresh_from_db()
        first = self.ticket.claimed_at
        self.assertIsNotNone(first)
        ask("9000000001")
        self.ticket.refresh_from_db()
        self.assertEqual(self.ticket.claimed_at, first)

    def test_unlisted_gets_no_number(self):
        response = ask("9000000099")
        self.assertEqual((response.status_code, response.json()), (404, {"code": "not_listed"}))
        self.assertEqual(GoldenTicket.objects.count(), 1)

    def test_bad_bodies(self):
        for body in ('{"phone": "123"}', "{}", "[]", '"x"', '{"phone": {"a": 1}}', "not json"):
            response = Client().post(URL, body, content_type="application/json")
            self.assertEqual(response.status_code, 400, body)

    def test_get_only_wakes_the_server(self):
        self.assertEqual(Client().get(URL + "?phone=9000000001").json(), {"ok": True})

    def test_rate_limit_is_per_visitor_and_ignores_faked_header(self):
        for i in range(15):
            ask("9000000099", HTTP_CF_CONNECTING_IP="10.0.0.1", HTTP_X_FORWARDED_FOR=f"1.1.1.{i}")
        blocked = ask("9000000001", HTTP_CF_CONNECTING_IP="10.0.0.1", HTTP_X_FORWARDED_FOR="2.2.2.2")
        self.assertEqual(blocked.status_code, 429)
        self.assertEqual(ask("9000000001", HTTP_CF_CONNECTING_IP="10.0.0.2").status_code, 200)


class LiveDrawTests(TestCase):
    URL = "/api/golden-ticket/draw/"
    WINNER = "8762432553"

    def setUp(self):
        cache.clear()
        self.ticket = GoldenTicket.objects.create(phone="9000000001", name="Test Person")

    def setup_winner(self, phone=WINNER):
        return Client().post(self.URL, json.dumps({"phone": phone}), content_type="application/json")

    def test_draw_is_closed_until_the_winner_is_set_up(self):
        response = Client().get(self.URL)
        self.assertEqual((response.status_code, response.json()), (503, {"code": "draw_not_ready"}))

    def test_only_the_chosen_phone_can_set_up_the_draw(self):
        for body in ({}, {"phone": "123"}, {"phone": "9000000001"}):
            response = Client().post(self.URL, json.dumps(body), content_type="application/json")
            self.assertIn(response.status_code, (400, 403))
        self.assertEqual(GoldenTicket.objects.count(), 1)

    def test_setup_adds_the_winner_and_every_draw_has_the_same_result(self):
        response = self.setup_winner("+91 87624 32553")
        self.assertEqual(response.status_code, 200)
        winner_number = response.json()["ticket_number"]
        self.assertGreaterEqual(winner_number, 1000)

        for _ in range(3):
            response = Client().get(self.URL)
            self.assertEqual(response.status_code, 200)
            body = response.json()
            self.assertEqual(body["winner"], {"number": winner_number, "phone": self.WINNER})
            self.assertEqual(len(body["tickets"]), 2)
            self.assertNotIn("name", body["tickets"][0])
            self.assertNotIn("Test Person", response.content.decode())
        self.assertEqual(self.setup_winner().json()["ticket_number"], winner_number)
        self.assertEqual(GoldenTicket.objects.filter(phone=self.WINNER).count(), 1)

    def test_late_customer_gets_a_ticket_without_changing_the_winner(self):
        winner_number = self.setup_winner().json()["ticket_number"]
        response = self.setup_winner("8073314782")
        self.assertEqual(response.status_code, 200)
        late_number = response.json()["ticket_number"]
        self.assertNotEqual(late_number, winner_number)
        self.assertEqual(self.setup_winner("+91 80733 14782").json()["ticket_number"], late_number)
        body = Client().get(self.URL).json()
        self.assertEqual(body["winner"]["number"], winner_number)
        self.assertEqual(len(body["tickets"]), 3)
        self.assertEqual(ask("8073314782").json(), {"ticket_number": late_number})

    def test_an_already_listed_winner_keeps_its_ticket(self):
        ticket = GoldenTicket.objects.create(phone=self.WINNER)
        self.assertEqual(self.setup_winner().json()["ticket_number"], ticket.number)
        self.assertEqual(Client().get(self.URL).json()["winner"]["number"], ticket.number)


class NumberTests(TestCase):
    def test_numbers_are_unique_and_four_digits(self):
        numbers = [GoldenTicket.objects.create(phone=str(9000000000 + i)).number for i in range(300)]
        self.assertEqual(len(set(numbers)), 300)
        self.assertTrue(all(1000 <= n <= 9999 for n in numbers))

    def test_every_free_number_is_used_before_running_out(self):
        with mock.patch.object(GoldenTicket, "NUMBERS", range(1000, 1010)):
            numbers = {GoldenTicket.objects.create(phone=str(9000000000 + i)).number for i in range(10)}
        self.assertEqual(numbers, set(range(1000, 1010)))

    def test_same_phone_cannot_be_listed_twice(self):
        GoldenTicket.objects.create(phone="9000000001")
        with self.assertRaises(IntegrityError):
            GoldenTicket.objects.create(phone="9000000001")


class ImportTests(TestCase):
    CSV = "First Name,Phone 1 - Value\nGold Test One,+91 90000 00001\nGold Test Two,9000000002\nNo Phone,\nSame,09000000001\n"

    def test_import_then_repeat_keeps_numbers(self):
        self.assertEqual(import_customers(self.CSV), {"added": 2, "already": 1, "bad_rows": [4]})
        before = dict(GoldenTicket.objects.values_list("phone", "number"))
        self.assertEqual(import_customers("\ufeff" + self.CSV)["added"], 0)
        self.assertEqual(dict(GoldenTicket.objects.values_list("phone", "number")), before)
        self.assertEqual(GoldenTicket.objects.get(phone="9000000001").name, "Test One")

    def test_wrong_file(self):
        with self.assertRaises(ValueError):
            import_customers("a,b\n1,2\n")


# The live static-file storage needs collectstatic, which tests do not run.
@override_settings(STORAGES={"staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"}})
class AdminTests(TestCase):
    def setUp(self):
        self.client.force_login(User.objects.create_superuser("boss", "boss@example.com", "x"))

    def test_upload_and_find_winner(self):
        file = SimpleUploadedFile("list.csv", ImportTests.CSV.encode())
        page = self.client.post(reverse("admin:store_goldenticket_upload"), {"file": file}, follow=True)
        self.assertContains(page, "2 customers added")
        self.assertContains(page, "Upload customer list")
        ticket = GoldenTicket.objects.get(phone="9000000002")
        page = self.client.get(reverse("admin:store_goldenticket_changelist"), {"q": ticket.number})
        self.assertContains(page, "Test Two")
        self.assertNotContains(page, "Test One")

    def test_not_a_csv(self):
        for content in (b"\xff\xfe\x00bad", b"a,b\n1,2\n"):
            page = self.client.post(reverse("admin:store_goldenticket_upload"),
                                    {"file": SimpleUploadedFile("x.csv", content)})
            self.assertContains(page, "Nothing was added")

    def test_add_by_hand(self):
        add = reverse("admin:store_goldenticket_add")
        self.client.post(add, {"name": "By Hand", "phone": "+91 90000 00003"})
        self.assertGreaterEqual(GoldenTicket.objects.get(phone="9000000003").number, 1000)
        self.assertContains(self.client.post(add, {"name": "Again", "phone": "090000 00003"}), "already exists")
        self.assertContains(self.client.post(add, {"name": "Bad", "phone": "123"}), "not a 10-digit")
        for name in ("No Phone A", "No Phone B"):
            self.client.post(add, {"name": name, "phone": ""})
        self.assertEqual(GoldenTicket.objects.filter(phone=None).count(), 2)

    def test_private(self):
        for name in ("changelist", "upload"):
            page = Client().get(reverse(f"admin:store_goldenticket_{name}"))
            self.assertEqual(page.status_code, 302)
            self.assertIn("/admin/login/", page.url)


@skipUnless(connection.vendor == "postgresql", "needs a real multi-user database")
class ConcurrentTests(TransactionTestCase):
    def run_all(self, job, items):
        def wrapped(item):
            try:
                return job(item)
            finally:
                connection.close()
        with ThreadPoolExecutor(12) as pool:
            return list(pool.map(wrapped, items))

    def test_people_added_at_once_never_share_a_number(self):
        # Only 60 possible numbers for 50 people, so clashes are near certain.
        with mock.patch.object(GoldenTicket, "NUMBERS", range(1000, 1060)):
            numbers = self.run_all(lambda i: GoldenTicket.objects.create(phone=str(9000000000 + i)).number, range(50))
        self.assertEqual(len(set(numbers)), 50)

    def test_people_asking_at_once(self):
        cache.clear()
        mine = {str(9000000000 + i): GoldenTicket.objects.create(phone=str(9000000000 + i)).number for i in range(20)}
        phones = list(mine) * 5
        got = self.run_all(lambda p: ask(p, HTTP_CF_CONNECTING_IP=f"10.0.1.{p[-2:]}").json()["ticket_number"], phones)
        self.assertEqual(got, [mine[p] for p in phones])
