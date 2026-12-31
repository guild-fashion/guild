"""All names and phone numbers here are made up. Razorpay and Resend are never called."""
import hashlib
import hmac
import json
from datetime import timedelta
from threading import Barrier, Thread
from unittest import mock, skipUnless
from urllib.parse import quote

from django.core.cache import cache
from django.db import connection
from django.test import Client, TestCase, TransactionTestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from store import prebooking
from store.models import PreBooking, PreBookingPayment, User

URL = "/api/pre-bookings/"
HOOK = "/api/razorpay/webhook/"
GOOD = {"name": "Test Person", "phone": "+91 90000 00001", "email": "test@example.com", "size": "L"}
PLACE = {"address": "1 Test Road", "city": "Mangalore", "state": "Karnataka", "pincode": "574 150"}


class FakeRazorpay:
    """Hands out orders, and says what has been paid on them."""

    def __init__(self):
        self.order, self.orders, self.paid, self.down = self, {}, {}, False

    def create(self, data, **_):
        if self.down:
            raise ConnectionError
        order_id = f"order_{len(self.orders) + 1}"
        self.orders[order_id] = data
        return {"id": order_id}

    def payments(self, order_id, **_):
        if self.down:
            raise ConnectionError
        return {"items": self.paid.get(order_id, [])}

    def pay(self, order_id, **changes):
        entity = {"id": f"pay_{order_id}", "order_id": order_id, "status": "captured",
                  "amount": self.orders[order_id]["amount"], "currency": "INR", **changes}
        self.paid.setdefault(order_id, []).append(entity)
        return entity


@override_settings(
    RAZORPAY_WEBHOOK_SECRET="hook", RESEND_API_KEY="key", FRONTEND_URL="https://shop.test",
    # The live static-file storage needs collectstatic, which tests do not run.
    STORAGES={"staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"}},
)
class Base(TestCase):
    def setUp(self):
        cache.clear()
        self.bank = FakeRazorpay()
        for target, new in (("store.prebooking._razorpay", lambda: self.bank), ("store.booking_email.requests.post", None)):
            patch = mock.patch(target, new) if new else mock.patch(target)
            self.post_email = patch.start()
            self.addCleanup(patch.stop)

    def post(self, url, body=None, **headers):
        return Client().post(url, json.dumps(body or {}), content_type="application/json", **headers)

    def book(self, **changes):
        return self.post(URL, {**GOOD, **changes})

    def look(self, token):
        with self.captureOnCommitCallbacks(execute=True):
            return Client().get(f"{URL}{token}/").json()

    def hook(self, entity, secret="hook", event="payment.captured"):
        body = json.dumps({"event": event, "payload": {"payment": {"entity": entity}}})
        signature = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
        with self.captureOnCommitCallbacks(execute=True):
            return Client().post(HOOK, body, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE=signature)

    def subjects(self):
        return [m["subject"].split(":")[0] for call in self.post_email.call_args_list for m in call.kwargs["json"]]

    def booked(self):
        booking = self.book().json()
        self.hook(self.bank.pay(booking["checkout"]["order_id"]))
        return PreBooking.objects.get(token=booking["token"])


class FeeTests(Base):
    def test_booking_opens_a_500_rupee_order(self):
        body = self.book().json()
        booking = PreBooking.objects.get()
        self.assertEqual((body["token"], body["checkout"]["amount"]), (booking.token, 50000))
        self.assertEqual((booking.phone, booking.fee, booking.balance, booking.delivery, booking.fee_paid), ("9000000001", 500, 999, 99, False))
        self.assertEqual(self.look(booking.token)["state"], "unpaid")

    def test_webhook_marks_it_paid_once(self):
        booking = self.booked()
        self.assertEqual(self.look(booking.token)["state"], "booked")
        self.hook(self.bank.paid["order_1"][0], event="order.paid")
        self.assertEqual(self.subjects(), ["You're pre-booked"])

    def test_paid_without_a_webhook(self):
        body = self.book().json()
        self.bank.pay(body["checkout"]["order_id"])
        self.assertEqual(self.look(body["token"])["state"], "booked")

    def test_bad_webhooks_change_nothing(self):
        order = self.book().json()["checkout"]["order_id"]
        entity = {"id": "pay_1", "order_id": order, "status": "captured", "amount": 50000, "currency": "INR"}
        self.assertEqual(self.hook(entity, secret="wrong").status_code, 400)
        with override_settings(RAZORPAY_WEBHOOK_SECRET=""):
            self.assertEqual(self.hook(entity, secret="").status_code, 400)
        for change in ({"amount": 100}, {"currency": "USD"}, {"status": "authorized"}, {"status": "failed"}, {"order_id": "order_x"}):
            self.assertEqual(self.hook({**entity, **change}).status_code, 200)
        self.assertFalse(PreBooking.objects.get().fee_paid)

    def test_trying_again_keeps_one_booking_and_one_order(self):
        first = self.book().json()
        second = self.book(token=first["token"], size="M").json()
        self.assertEqual(second["checkout"]["order_id"], first["checkout"]["order_id"])
        self.assertEqual(PreBooking.objects.get().size, "M")

    def test_trying_again_after_paying_never_charges_twice(self):
        first = self.book().json()
        self.bank.pay(first["checkout"]["order_id"])
        self.assertIsNone(self.post(f"{URL}{first['token']}/pay/").json()["checkout"])
        self.assertEqual(self.look(first["token"])["state"], "booked")
        self.assertEqual(len(self.bank.orders), 1)

    def test_second_shirt_needs_a_yes(self):
        self.booked()
        again = self.book()
        self.assertEqual((again.status_code, again.json()), (409, {"code": "already_booked"}))
        self.assertEqual(self.book(again=True).status_code, 200)

    def test_razorpay_down_then_back(self):
        self.bank.down = True
        broken = self.book()
        self.assertEqual((broken.status_code, broken.json()["code"]), (503, "payment_unavailable"))
        self.bank.down = False
        self.assertEqual(self.book(token=broken.json()["token"]).status_code, 200)
        self.assertEqual(PreBooking.objects.count(), 1)

    def test_visitor_cannot_set_money_fields(self):
        self.book(fee_paid=True, fee=1, balance=0, delivery=0, balance_open=True, code="SW-AAAAA")
        booking = PreBooking.objects.get()
        self.assertEqual((booking.fee_paid, booking.fee, booking.balance, booking.delivery, booking.balance_open), (False, 500, 999, 99, False))

    def test_bad_input(self):
        for field, values in {"name": ("  ", "x" * 121, 5), "phone": ("123",), "email": ("", "nope", 5), "size": ("S", ["L"])}.items():
            for value in values:
                response = self.book(**{field: value})
                self.assertEqual((response.status_code, response.json()), (400, {"code": f"invalid_{field}"}), value)
            cache.clear()
        for body in ("[]", "not json"):
            self.assertEqual(Client().post(URL, body, content_type="application/json").status_code, 400)
        self.assertEqual(PreBooking.objects.count(), 0)

    def test_nothing_public(self):
        self.book()
        self.assertEqual(Client().get(URL).json(), {"ok": True, "sold_out": False, "sold_out_sizes": []})
        self.assertEqual(Client().get(f"{URL}{PreBooking.objects.get().code}/").status_code, 404)

    def test_in_app_browser_return(self):
        token = self.book().json()["token"]
        back = f"{URL}{token}/return/"
        self.assertEqual(Client().post(back, {"razorpay_payment_id": "pay_fake"})["Location"], f"https://shop.test/booking/{token}?confirming=1")
        self.assertEqual(Client().post(back, {"error[code]": "BAD"})["Location"], f"https://shop.test/booking/{token}")
        self.assertFalse(PreBooking.objects.get().fee_paid)

    def test_rate_limit(self):
        for _ in range(15):
            self.post(URL, GOOD, HTTP_CF_CONNECTING_IP="10.0.0.1")
        self.assertEqual(self.post(URL, GOOD, HTTP_CF_CONNECTING_IP="10.0.0.1").status_code, 429)

    def test_email_failure_does_not_lose_the_payment(self):
        import requests
        self.post_email.side_effect = requests.ConnectionError
        self.assertTrue(self.booked().fee_paid)


class BalanceTests(Base):
    def setUp(self):
        super().setUp()
        self.staff = Client()
        self.staff.force_login(User.objects.create_superuser("boss", "boss@example.com", "x"))
        self.page = reverse("admin:store_prebooking_changelist")

    def act(self, action):
        return self.staff.post(self.page, {"action": action, "_selected_action": list(PreBooking.objects.values_list("pk", flat=True))}, follow=True)

    def test_full_journey(self):
        booking = self.booked()
        pay = f"{URL}{booking.token}/pay/"
        self.assertIsNone(self.post(pay, PLACE).json()["checkout"])  # not open yet

        self.assertContains(self.act("open_balance"), "1 opened, 1 emailed")
        self.assertEqual(self.look(booking.token)["state"], "balance_due")
        for field in PLACE:
            self.assertEqual(self.post(pay, {**PLACE, field: ""}).json(), {"code": f"invalid_{field}"})
        checkout = self.post(pay, PLACE).json()["checkout"]
        self.assertEqual(checkout["amount"], 109800)  # 999 + 99 delivery
        self.hook(self.bank.pay(checkout["order_id"]))

        self.assertEqual(self.look(booking.token)["state"], "paid")
        booking.refresh_from_db()
        self.assertEqual((booking.address, booking.pincode), ("1 Test Road", "574150"))
        self.assertEqual(self.subjects(), ["You're pre-booked", "Your Sinful White is ready", "Paid in full"])
        for call in self.post_email.call_args_list:
            self.assertIn("₹1,098 (₹99 delivery included)", call.kwargs["json"][0]["text"])

    def test_delivery_can_be_waived_for_store_pickup(self):
        booking = self.booked()
        self.act("open_balance")
        pay = f"{URL}{booking.token}/pay/"
        first = self.post(pay, PLACE).json()["checkout"]
        PreBooking.objects.update(delivery=0)
        second = self.post(pay, PLACE).json()["checkout"]
        self.assertEqual((first["amount"], second["amount"]), (109800, 99900))

    def test_unpaid_and_cancelled_are_not_opened(self):
        self.book()
        self.assertContains(self.act("open_balance"), "0 opened")
        PreBooking.objects.update(fee_paid=True, cancelled=True)
        self.act("open_balance")
        self.assertFalse(PreBooking.objects.get().balance_open)

    def test_admin_list_is_private_and_has_the_link(self):
        booking = self.booked()
        self.act("open_balance")
        self.assertEqual(Client().get(self.page).status_code, 302)
        response = self.staff.get(self.page, {"q": "9000000001"})
        self.assertContains(response, booking.code)
        self.assertContains(response, f"shop.test/booking/{booking.token}")
        self.assertContains(response, quote("₹1,098 (₹99 delivery included)"))
        self.assertContains(self.staff.get(reverse("admin:store_prebooking_change", args=[booking.pk])), "pay_order_1")

    def test_money_after_cancelling_is_still_recorded(self):
        body = self.book().json()
        PreBooking.objects.update(cancelled=True)
        self.hook(self.bank.pay(body["checkout"]["order_id"]))
        self.assertTrue(PreBooking.objects.get().fee_paid)
        self.assertIsNotNone(PreBookingPayment.objects.get().paid_at)


def fill(count, size="M", **changes):
    """`count` paid bookings from other people."""
    for _ in range(count):
        PreBooking.objects.create(**{
            "drop": "sinful-white", "size": size, "name": "Other", "phone": "9000000002", "fee": 500, "balance": 999, "fee_paid": True, **changes,
        })


def let_holds_run_out():
    PreBooking.objects.filter(fee_paid=False).update(held_until=timezone.now() - timedelta(seconds=1))


def taken():
    return PreBooking.objects.filter(prebooking.TAKEN).count()


class StockTests(Base):
    def setUp(self):
        super().setUp()
        self.staff = Client()
        self.staff.force_login(User.objects.create_superuser("boss", "boss@example.com", "x"))
        self.page = reverse("admin:store_prebooking_changelist")

    def act(self, action, *bookings):
        return self.staff.post(self.page, {"action": action, "_selected_action": [b.pk for b in bookings]}, follow=True)

    def edit(self, booking, **changes):
        form = {f: getattr(booking, f) for f in ("drop", "size", "name", "phone", "email", "fee", "balance", "delivery")}
        inline = {f"payments-{k}": 0 for k in ("TOTAL_FORMS", "INITIAL_FORMS")}
        # Payments are listed read-only, but Django still wants their ids back.
        for i, payment in enumerate(booking.payments.all()):
            inline.update({f"payments-{i}-id": payment.pk, f"payments-{i}-booking": booking.pk, "payments-TOTAL_FORMS": i + 1, "payments-INITIAL_FORMS": i + 1})
        return self.staff.post(reverse("admin:store_prebooking_change", args=[booking.pk]), {**form, **inline, **changes}, follow=True)

    def refused(self, response, code):
        self.assertEqual((response.status_code, response.json()["code"]), (409, code))

    def stock(self):
        return Client().get(URL).json()

    def test_the_limit_is_50(self):
        self.assertEqual(prebooking.STOCK, 50)

    def test_the_50th_is_sold_and_the_51st_is_not(self):
        fill(49)
        self.assertFalse(self.stock()["sold_out"])
        self.assertEqual(self.look(self.booked().token)["state"], "booked")
        self.assertEqual(self.stock(), {"ok": True, "sold_out": True, "sold_out_sizes": ["M", "L", "XL"]})
        self.refused(self.book(phone="9000000003"), "sold_out")
        self.assertEqual((PreBooking.objects.count(), taken(), len(self.bank.orders)), (50, 50, 1))

    def test_the_last_shirt_is_kept_for_whoever_is_paying(self):
        fill(49)
        first = self.book().json()
        self.assertEqual(first["checkout"]["timeout"], 600)
        self.assertLess(prebooking.PAY_WITHIN, prebooking.HOLD)
        self.refused(self.book(phone="9000000003"), "all_held")
        self.assertFalse(self.stock()["sold_out"])  # it may come back
        self.assertEqual(self.book(token=first["token"]).status_code, 200)  # their own place
        let_holds_run_out()
        self.assertEqual(self.book(phone="9000000003").status_code, 200)

    def test_late_payment_is_recorded_and_marked_for_refund(self):
        fill(49)
        late = self.book().json()
        let_holds_run_out()
        fill(1)
        self.assertEqual(self.look(late["token"])["state"], "sold_out")
        self.hook(self.bank.pay(late["checkout"]["order_id"]))
        booking = PreBooking.objects.get(token=late["token"])
        self.assertEqual((booking.fee_paid, booking.refund, taken()), (True, "due", 50))
        self.assertIsNotNone(booking.payments.get().paid_at)
        self.assertEqual(self.look(late["token"])["state"], "refund_due")
        self.assertEqual(self.subjects(), ["No shirt left for your payment"])

        page = self.staff.get(self.page)
        self.assertContains(page, "REFUND DUE")
        self.assertContains(page, "1 waiting for a refund")
        self.assertContains(self.act("open_balance", booking), "0 opened")
        self.act("mark_refunded", booking)  # only asks
        self.assertEqual(self.look(late["token"])["state"], "refund_due")
        self.staff.post(self.page, {"action": "mark_refunded", "_selected_action": [booking.pk], "confirm": "1"})
        self.assertEqual(self.look(late["token"])["state"], "refunded")
        self.assertNotContains(self.staff.get(self.page), "REFUND DUE")
        self.assertIsNone(self.post(f"{URL}{late['token']}/pay/").json()["checkout"])

    def test_late_payment_is_fine_while_there_are_shirts(self):
        fill(48)
        late = self.book().json()
        let_holds_run_out()
        self.hook(self.bank.pay(late["checkout"]["order_id"]))
        self.assertEqual(self.look(late["token"])["state"], "booked")

    def test_starting_again_after_the_hold_ran_out(self):
        fill(49)
        late = self.book().json()
        let_holds_run_out()
        fill(1)
        self.refused(self.post(f"{URL}{late['token']}/pay/"), "sold_out")
        self.refused(self.book(token=late["token"]), "sold_out")
        # Unless they had in fact paid, and we had not heard.
        PreBooking.objects.filter(name="Other").last().delete()
        self.bank.pay(late["checkout"]["order_id"])
        self.assertIsNone(self.book(token=late["token"]).json()["checkout"])
        self.assertEqual(taken(), 50)

    def test_balance_is_still_taken_when_sold_out(self):
        booking = self.booked()
        fill(49)
        self.act("open_balance", booking)
        checkout = self.post(f"{URL}{booking.token}/pay/", PLACE).json()["checkout"]
        self.assertNotIn("timeout", checkout)
        self.hook(self.bank.pay(checkout["order_id"]))
        self.assertEqual(self.look(booking.token)["state"], "paid")

    def test_cancelling_frees_the_place_and_undoing_it_respects_the_limit(self):
        fill(49)
        booking = self.booked()
        self.edit(booking, cancelled="on")
        self.assertEqual((taken(), self.stock()["sold_out"]), (49, False))
        other = self.book(phone="9000000003").json()
        self.hook(self.bank.pay(other["checkout"]["order_id"]))
        self.assertEqual(taken(), 50)
        self.assertContains(self.edit(booking), "Every shirt is taken.")
        booking.refresh_from_db()
        self.assertTrue(booking.cancelled)
        PreBooking.objects.filter(token=other["token"]).update(cancelled=True)
        self.edit(booking)
        booking.refresh_from_db()
        self.assertFalse(booking.cancelled)

    def test_money_after_cancelling_is_marked_for_refund(self):
        body = self.book().json()
        PreBooking.objects.update(cancelled=True)
        self.hook(self.bank.pay(body["checkout"]["order_id"]))
        self.assertEqual((PreBooking.objects.get().refund, self.subjects()), ("due", ["We are returning your payment"]))

    def test_fee_by_hand_respects_the_limit(self):
        fill(49)
        fill(2, fee_paid=False)
        response = self.act("mark_fee_paid", *PreBooking.objects.filter(fee_paid=False))
        self.assertContains(response, "1 marked")
        self.assertContains(response, "give the money back")
        self.assertEqual(taken(), 50)

    @mock.patch.dict(prebooking.SIZE_STOCK, {"M": 1})
    def test_limit_per_size(self):
        first = self.book(size="L").json()
        fill(1, "M")
        self.assertEqual(self.stock(), {"ok": True, "sold_out": False, "sold_out_sizes": ["M"]})
        self.refused(self.book(size="M", phone="9000000003"), "size_sold_out")
        # Changing an unpaid booking to a size that has gone leaves it as it was.
        self.refused(self.book(token=first["token"], size="M", name="Changed"), "size_sold_out")
        booking = PreBooking.objects.get(token=first["token"])
        self.assertEqual((booking.size, booking.name), ("L", "Test Person"))
        self.assertEqual(self.book(token=first["token"], size="XL").status_code, 200)
        self.hook(self.bank.pay(first["checkout"]["order_id"]))
        booking.refresh_from_db()
        self.assertEqual((booking.size, booking.refund), ("XL", ""))
        self.assertContains(self.edit(booking, size="M"), "This size is sold out.")

    @mock.patch.dict(prebooking.SIZE_STOCK, {"M": 1})
    def test_changing_size_moves_the_held_place(self):
        first = self.book(size="M").json()
        self.refused(self.book(size="M", phone="9000000003"), "all_held")
        self.book(token=first["token"], size="L")
        self.assertEqual(self.book(size="M", phone="9000000003").status_code, 200)

    def test_size_can_change_on_the_last_held_shirt(self):
        fill(49)
        first = self.book().json()
        self.assertEqual(self.book(token=first["token"], size="XL").status_code, 200)
        self.assertEqual(PreBooking.objects.get(token=first["token"]).size, "XL")


@skipUnless(connection.vendor == "postgresql", "needs a database that takes many writers at once")
class RaceTests(TransactionTestCase):
    """Run with DATABASE_URL pointing at a throwaway Postgres."""

    def together(self, jobs):
        gate, answers = Barrier(len(jobs)), []

        def run(job):
            try:
                gate.wait()
                answers.append(job())
            finally:
                connection.close()

        threads = [Thread(target=run, args=(job,)) for job in jobs]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        self.assertEqual(len(answers), len(jobs))  # nobody crashed or deadlocked
        return answers

    def test_twelve_people_want_the_last_two(self):
        fill(48)
        waiting = [PreBooking(drop="sinful-white", size="L", name="T", phone="9000000001", fee=500) for _ in range(12)]
        answers = self.together([lambda b=b: prebooking.hold_place(b) for b in waiting])
        self.assertEqual((answers.count(""), answers.count("all_held")), (2, 10))

    @mock.patch("store.prebooking.send_booking_emails")
    def test_twelve_late_payments_for_the_last_two(self, emails):
        fill(48)
        fill(12, "L", fee_paid=False)
        orders = [
            PreBookingPayment.objects.create(booking=b, kind="fee", amount=500, order_id=f"order_{b.pk}").order_id
            for b in PreBooking.objects.filter(fee_paid=False)
        ]
        entity = {"status": "captured", "amount": 50000, "currency": "INR"}
        # Each one arrives twice, as Razorpay does with two webhooks.
        self.together([lambda o=o: prebooking.record_payment(o, {**entity, "id": f"pay_{o}"}) for o in orders * 2])
        self.assertEqual((taken(), PreBooking.objects.filter(refund="due").count()), (50, 10))
        kinds = [call.args[1] for call in emails.call_args_list]
        self.assertEqual((kinds.count("fee_paid"), kinds.count("refund_due"), len(kinds)), (2, 10, 12))
