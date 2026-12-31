"""Every customer email: what it says, when it goes out and when it must not. Nothing is really sent."""
from unittest import mock

import requests
from django.contrib.staticfiles import finders
from django.test import Client, override_settings
from django.urls import reverse

from store import booking_email
from store.models import ContactQuery, PreBooking, User
from store.tests_prebooking import PLACE, URL, Base

NASTY = '<img src=x onerror=alert(1)>"&{code}'
TRACKING = {"courier": "Test Courier", "tracking_number": "TC123"}


class EmailBase(Base):
    def setUp(self):
        super().setUp()
        self.staff = Client()
        self.staff.force_login(User.objects.create_superuser("boss", "boss@example.com", "x"))
        self.page = reverse("admin:store_prebooking_changelist")

    def act(self, action, *items, page=None, confirm=True):
        data = {"action": action, "_selected_action": [i.pk for i in items]}
        return self.staff.post(page or self.page, {**data, **({"confirm": "1"} if confirm else {})}, follow=True)

    def edit(self, booking, **changes):
        form = {f: getattr(booking, f) for f in ("drop", "size", "name", "phone", "email", "fee", "balance", "delivery", "courier", "tracking_number", "tracking_url")}
        inline = {}
        for i, payment in enumerate(booking.payments.all()):
            inline.update({f"payments-{i}-id": payment.pk, f"payments-{i}-booking": booking.pk})
        inline.update({"payments-TOTAL_FORMS": booking.payments.count(), "payments-INITIAL_FORMS": booking.payments.count()})
        response = self.staff.post(reverse("admin:store_prebooking_change", args=[booking.pk]), {**form, **inline, **changes}, follow=True)
        booking.refresh_from_db()
        return response

    def emails(self):
        return [m for call in self.post_email.call_args_list for m in call.kwargs["json"]]

    def paid(self, **changes):
        booking = self.booked()
        PreBooking.objects.filter(pk=booking.pk).update(**{"balance_paid": True, "address": "1 Test Road", "city": "Mangalore", "state": "Karnataka", "pincode": "574150", **changes})
        booking.refresh_from_db()
        self.post_email.reset_mock()
        return booking


class LookTests(EmailBase):
    def test_every_email_in_both_versions(self):
        booking = self.paid(name=NASTY, **TRACKING, tracking_url="https://track.example/TC123")
        for kind in booking_email.EMAILS:
            with self.subTest(kind):
                message = booking_email._booking_message(booking, kind)
                self.assertNotIn("<img src=x", message["html"])
                self.assertIn("&lt;img src=x onerror=alert(1)&gt;", message["html"])
                self.assertIn(NASTY, message["text"])
                for version in ("html", "text"):
                    self.assertIn(booking.code, message[version])
                    self.assertIn("@guildstore.on1ine", message[version])
                self.assertIn('src="https://api.guildstore.online/static/store/email/logo.png"', message["html"])
                self.assertIn('alt="GUILD"', message["html"])
                self.assertEqual("shirt.jpg" in message["html"], kind in booking_email.WITH_SHIRT)
                self.assertEqual(booking.token in message["html"], "only for you" in message["html"])

    def test_who_cancelled_decides_what_is_promised(self):
        booking = self.booked()
        text = {k: booking_email._booking_message(booking, k)["text"] for k in ("fee_paid", "cancelled", "cancelled_by_guild")}
        self.assertNotIn("refund", text["fee_paid"])
        self.assertIn("₹500 booking fee is not refunded", text["cancelled"])
        self.assertNotIn("back", text["cancelled"])
        self.assertIn("We are sending your ₹500 back", text["cancelled_by_guild"])

    def test_the_pictures_ship_with_the_backend(self):
        for name in ("logo.png", "shirt.jpg", "spider.png"):
            self.assertIsNotNone(finders.find(f"store/email/{name}"), name)

    def test_a_broken_template_does_not_lose_the_payment(self):
        with mock.patch("store.booking_email.render_to_string", side_effect=ValueError):
            self.assertTrue(self.booked().fee_paid)


class ShippedTests(EmailBase):
    def test_needs_tracking_then_asks_then_sends_once(self):
        booking = self.paid()
        self.assertContains(self.act("ship", booking, confirm=False), "add the courier and tracking number first")
        self.edit(booking, **TRACKING, tracking_url="https://track.example/TC123")
        self.assertEqual(self.emails(), [])  # saving sends nothing
        self.assertContains(self.act("ship", booking, confirm=False), "Yes, email them")
        self.assertEqual(self.emails(), [])
        self.assertContains(self.act("ship", booking), "1 marked, 1 emailed")
        self.act("ship", booking)
        [message] = self.emails()
        self.assertEqual(message["to"], ["test@example.com"])
        for part in ("Test Courier", "TC123", "https://track.example/TC123", "1 Test Road"):
            self.assertIn(part, message["text"])
        booking.refresh_from_db()
        self.assertIsNotNone(booking.shipped_at)

    def test_corrected_tracking_can_be_sent_again(self):
        booking = self.paid(**TRACKING)
        self.act("ship", booking)
        booking.refresh_from_db()
        self.edit(booking, notes="nothing to do with it")
        self.act("ship", booking)
        self.assertEqual(len(self.emails()), 1)
        self.edit(booking, tracking_number="TC999")
        self.act("ship", booking)
        self.assertIn("TC999", self.emails()[1]["text"])

    def test_not_for_unpaid_cancelled_or_refunded(self):
        for changes in ({"balance_paid": False}, {"cancelled": True}, {"refund": "due"}):
            booking = PreBooking.objects.create(**{"drop": "sinful-white", "size": "L", "name": "T", "phone": "9000000001", "email": "a@example.com",
                                                   "fee": 500, "balance": 999, "fee_paid": True, "balance_paid": True, **TRACKING, **changes})
            self.act("ship", booking)
        self.assertEqual(self.emails(), [])
        self.assertFalse(PreBooking.objects.exclude(shipped_at=None).exists())

    def test_bad_tracking_link_is_refused(self):
        booking = self.paid()
        self.edit(booking, **TRACKING, tracking_url="javascript:alert(1)")
        self.assertEqual(booking.tracking_url, "")

    def test_a_failed_email_can_be_retried(self):
        booking = self.paid(**TRACKING)
        self.post_email.side_effect = requests.ConnectionError
        self.assertContains(self.act("ship", booking), "the email failed")
        booking.refresh_from_db()
        self.assertIsNotNone(booking.shipped_at)
        self.post_email.side_effect = None
        self.assertContains(self.act("ship", booking), "1 marked, 1 emailed")

    @override_settings(RESEND_API_KEY="")
    def test_no_key_says_so(self):
        self.assertContains(self.act("ship", self.paid(**TRACKING)), "the email failed")
        self.assertEqual(self.emails(), [])


class CancelledAndRefundedTests(EmailBase):
    def test_ticking_cancelled_is_silent_and_the_action_emails(self):
        booking = self.booked()
        self.post_email.reset_mock()
        self.edit(booking, cancelled="on")
        self.assertEqual((booking.cancelled, self.emails()), (True, []))
        self.act("cancel", booking)
        self.act("cancel", booking)
        [message] = self.emails()
        self.assertIn("₹500 booking fee is not refunded", message["text"])
        self.assertContains(self.act("mark_refunded", booking, confirm=False), "the booking fee is kept")
        self.act("mark_refunded", booking)
        self.assertEqual(len(self.emails()), 1)
        self.assertNotIn(booking.token, message["text"])

    def test_the_action_cancels_too_but_only_after_a_yes(self):
        booking = self.booked()
        self.act("cancel", booking, confirm=False)
        booking.refresh_from_db()
        self.assertFalse(booking.cancelled)
        self.act("cancel", booking)
        booking.refresh_from_db()
        self.assertTrue(booking.cancelled)

    def test_unpaid_and_shipped_are_not_cancelled(self):
        self.book()
        self.act("cancel", PreBooking.objects.get())
        shipped = self.booked_again()
        self.act("ship", shipped)
        self.post_email.reset_mock()
        self.act("cancel", shipped)
        self.assertEqual((PreBooking.objects.filter(cancelled=True).count(), self.emails()), (0, []))

    def booked_again(self):
        return PreBooking.objects.create(drop="sinful-white", size="L", name="T", phone="9000000004", email="b@example.com",
                                         fee=500, balance=999, fee_paid=True, balance_paid=True, **TRACKING)

    def test_refund_after_cancelling(self):
        booking = self.booked()
        self.post_email.reset_mock()
        self.act("mark_refunded", booking)
        self.assertEqual(self.emails(), [])  # not cancelled, so not refunded
        PreBooking.objects.update(cancelled=True)
        booking.refresh_from_db()
        self.assertContains(self.edit(booking, cancelled="on", refund_amount="501"), "They paid ₹500")
        self.edit(booking, cancelled="on", refund_amount="300")
        self.assertContains(self.act("mark_refunded", booking, confirm=False), "₹300 was sent back")
        self.act("mark_refunded", booking)
        self.act("mark_refunded", booking)
        [message] = self.emails()
        self.assertIn("We have sent your ₹300 back", message["text"])
        self.assertEqual(self.look(booking.token)["state"], "refunded")

    def both_paid(self):
        body = self.booked()
        self.act("open_balance", body)
        order = self.post(f"{URL}{body.token}/pay/", PLACE).json()["checkout"]["order_id"]
        self.hook(self.bank.pay(order))
        return body

    def test_customer_cancels_after_paying_in_full(self):
        booking = self.both_paid()
        self.act("cancel", booking)
        self.assertIn("We are sending the other ₹1,098 you paid back", self.emails()[-1]["text"])
        self.act("mark_refunded", booking)
        self.assertIn("₹1,098 back", self.emails()[-1]["text"])  # the fee is kept

    def test_guild_cancels_and_refunds_everything(self):
        booking = self.both_paid()
        self.act("cancel_by_guild", booking, confirm=False)
        self.assertEqual(self.look(booking.token)["state"], "paid")
        self.act("cancel_by_guild", booking)
        self.act("cancel_by_guild", booking)
        self.act("cancel", booking)
        self.assertEqual(self.look(booking.token)["state"], "refund_due")
        self.assertContains(self.staff.get(self.page), "REFUND DUE")
        self.act("mark_refunded", booking)
        self.assertEqual([m["subject"].split(":")[0] for m in self.emails()[-2:]], ["We cancelled your booking", "Your money is on its way back"])
        for message in self.emails()[-2:]:
            self.assertIn("₹1,598 back", message["text"])
        self.assertEqual(self.look(booking.token)["state"], "refunded")

    def test_late_payment_emails_name_only_the_late_money(self):
        booking = self.booked()
        self.act("open_balance", booking)
        order = self.post(f"{URL}{booking.token}/pay/", PLACE).json()["checkout"]["order_id"]
        PreBooking.objects.update(cancelled=True)
        entity = self.bank.pay(order)
        self.post_email.reset_mock()
        self.hook(entity)
        self.hook(entity)
        [message] = self.emails()
        self.assertIn("₹1,098 reached us after this booking was cancelled", message["text"])
        self.act("mark_refunded", booking)
        self.assertIn("₹1,098 back", self.emails()[-1]["text"])

    def test_no_email_address_is_said(self):
        booking = self.booked()
        PreBooking.objects.update(email="")
        self.assertContains(self.act("cancel", booking), "No email address")

    def test_staff_without_rights_cannot_email(self):
        booking = self.booked()
        self.post_email.reset_mock()
        self.staff.force_login(User.objects.create_user("helper", password="x", is_staff=True))
        self.act("cancel", booking)
        booking.refresh_from_db()
        self.assertEqual((booking.cancelled, self.emails()), (False, []))


class ContactReplyTests(EmailBase):
    def setUp(self):
        super().setUp()
        self.page = reverse("admin:store_contactquery_changelist")
        self.query = ContactQuery.objects.create(name=NASTY, email="ask@example.com", phone="9000000001", query="Do you ship?\n<b>Now</b>")

    def write(self, text):
        self.staff.post(reverse("admin:store_contactquery_change", args=[self.query.pk]), {"reply": text}, follow=True)
        self.query.refresh_from_db()

    def test_write_save_confirm_send_once(self):
        self.assertContains(self.act("send_reply", self.query, confirm=False), "write the reply first")
        self.act("send_reply", self.query)
        self.write("Yes, all over India.\nAsk us anything.")
        self.act("send_reply", self.query, confirm=False)
        self.assertEqual(self.emails(), [])
        self.act("send_reply", self.query)
        self.act("send_reply", self.query)
        [message] = self.emails()
        self.assertEqual(message["to"], ["ask@example.com"])
        self.assertIn("Yes, all over India.<br>Ask us anything.", message["html"])
        self.assertIn("&lt;b&gt;Now&lt;/b&gt;", message["html"])
        self.assertNotIn("<b>Now", message["html"])
        self.assertIn("> Do you ship?\n> <b>Now</b>", message["text"])
        self.query.refresh_from_db()
        self.assertTrue(self.query.is_resolved)
        self.write("One more thing.")
        self.act("send_reply", self.query)
        self.assertEqual(len(self.emails()), 2)

    def test_failure_can_be_retried(self):
        self.write("Yes.")
        self.post_email.side_effect = requests.ConnectionError
        self.assertContains(self.act("send_reply", self.query), "1 failed")
        self.query.refresh_from_db()
        self.assertEqual((self.query.replied_at, self.query.is_resolved), (None, False))

    def test_the_public_form_sends_nothing_and_cannot_set_the_reply(self):
        body = {"name": "A", "email": "a@example.com", "phone": "1", "query": "Hi", "reply": "Fake", "replied_at": "2026-01-01T00:00:00Z"}
        response = self.post("/api/queries/", body)
        self.assertEqual(response.status_code, 201)
        self.assertNotIn("reply", response.json())
        made = ContactQuery.objects.get(email="a@example.com")
        self.assertEqual((made.reply, made.replied_at, self.emails()), ("", None, []))
