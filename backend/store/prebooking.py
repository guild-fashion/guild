"""
Pre-bookings: pay a booking fee now, the balance when the shirt is ready.

GET  /api/pre-bookings/                -> {"ok", "sold_out", "sold_out_sizes"}, also wakes a sleeping server
POST /api/pre-bookings/                {"name","phone","email","size"} -> {"token", "checkout"}
GET  /api/pre-bookings/<token>/        -> the booking, after asking Razorpay about open payments
POST /api/pre-bookings/<token>/pay/    -> {"token", "checkout"} for whatever is due next
POST /api/pre-bookings/<token>/return/ -> Razorpay sends in-app browsers here after paying
POST /api/razorpay/webhook/            -> Razorpay tells us about a payment

The browser is never believed about money. A booking is paid only when Razorpay
says so, by signed webhook or when we ask it ourselves. Each payment has one
Razorpay order, and Razorpay lets an order be paid only once.

Never more than STOCK shirts. A place is kept for a short time while someone
pays, so the last shirt is not offered to two people. If money still arrives
too late, it is recorded and marked "Refund due" for a person to send back.
"""

import hashlib
import hmac
import json
import logging
import re
from datetime import timedelta

import razorpay
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import connection, transaction
from django.db.models import Count, Q
from django.http import HttpResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from .booking_email import send_booking_emails
from .models import PreBooking, PreBookingPayment
from .phone import normalise_phone

log = logging.getLogger(__name__)

# Keep in step with web/src/data/drop.ts.
DROP = "sinful-white"
SIZES = ("M", "L", "XL")
PRICE = 1499
FEE = 500
DELIVERY = 99  # flat, all of India, added to the second payment

STOCK = 50  # all sizes together (founder, 2026-12-30)
SIZE_STOCK = {}  # pieces per size, {"M": ..., "L": ..., "XL": ...}. A size left out only has the total limit.

PAY_WITHIN = timedelta(minutes=10)  # then Razorpay's window closes
HOLD = timedelta(minutes=20)  # longer, so a slow bank does not cost someone their shirt
STOCK_LOCK = 501499  # any fixed number that nothing else in this database locks on


class PaymentUnavailable(Exception):
    """Razorpay could not be reached, or its keys are missing or wrong."""


# --- The 50 -----------------------------------------------------------------

TAKEN = Q(fee_paid=True, cancelled=False, refund="")


def _full(bookings, size) -> str:
    """'sold_out', 'size_sold_out', or '' if these bookings leave a shirt in this size."""
    count = dict(bookings.order_by().values_list("size").annotate(Count("pk")))
    if sum(count.values()) >= STOCK:
        return "sold_out"
    return "size_sold_out" if size in SIZE_STOCK and count.get(size, 0) >= SIZE_STOCK[size] else ""


def no_room(size, but=None) -> str:
    """
    Why one more shirt in this size cannot be given out, or ''. `but` is the
    booking asking. Call it inside a transaction, after locking that booking:
    from here until the transaction ends, nobody else can take a place.
    """
    if connection.vendor == "postgresql":
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(%s)", [STOCK_LOCK])
    others = PreBooking.objects.filter(drop=DROP).exclude(pk=but)
    held = Q(fee_paid=False, cancelled=False, held_until__gt=timezone.now())
    return _full(others.filter(TAKEN), size) or (_full(others.filter(TAKEN | held), size) and "all_held")


def sold_out_sizes() -> list[str]:
    """Paid for only. A shirt someone is still paying for can come back."""
    taken = PreBooking.objects.filter(TAKEN, drop=DROP)
    return [size for size in SIZES if _full(taken, size)]


def hold_place(booking, **details) -> str:
    """Keep a shirt while this customer pays. If there is none, nothing changes and we say why."""
    with transaction.atomic():
        if booking.pk:
            booking = PreBooking.objects.select_for_update().get(pk=booking.pk)
            if state_of(booking) != "unpaid":
                return ""
        problem = no_room(details.get("size", booking.size), but=booking.pk)
        if not problem:
            for field, value in details.items():
                setattr(booking, field, value)
            booking.held_until = timezone.now() + HOLD
            booking.save()
    return problem


# --- Razorpay ---------------------------------------------------------------

def _razorpay():
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


def record_payment(order_id, entity) -> bool:
    """Take a payment as Razorpay describes it. Safe to call again for the same one."""
    with transaction.atomic():
        # Always lock the booking before the stock, here and everywhere else.
        booking = PreBooking.objects.select_for_update().filter(payments__order_id=order_id).first()
        if booking is None:
            return False
        payment = booking.payments.get(order_id=order_id)
        if payment.paid_at:
            return True
        if (entity.get("status"), entity.get("amount"), entity.get("currency")) != ("captured", payment.amount * 100, "INR"):
            return False
        payment.payment_id = entity["id"]
        payment.paid_at = timezone.now()
        payment.save(update_fields=["payment_id", "paid_at"])
        is_fee = payment.kind == PreBookingPayment.FEE
        flag = "fee_paid" if is_fee else "balance_paid"
        if getattr(booking, flag):
            log.error("Booking %s was paid twice (%s). Refund one.", booking.code, payment.kind)
            return True
        setattr(booking, flag, True)
        if booking.cancelled or booking.refund or (is_fee and no_room(booking.size, but=booking.pk)):
            # The money is real but there is no shirt for it. A person sends it back.
            # Send back this payment only, or everything if a refund was already owed.
            booking.refund_amount = None if booking.refund == PreBooking.REFUND_DUE else payment.amount
            booking.refund = PreBooking.REFUND_DUE
            booking.emailed.pop("refunded", None)  # an earlier refund does not cover this money
            transaction.on_commit(lambda: send_booking_emails([booking], "refund_due"))
            log.error("Booking %s was paid (%s) with no shirt left for it. Refund it.", booking.code, payment.kind)
        else:
            transaction.on_commit(lambda: send_booking_emails([booking], flag))
        booking.save(update_fields=[flag, "refund", "refund_amount", "emailed"])
    return True


def ask_razorpay(payment) -> bool:
    """Has this order been paid? Covers a late or missing webhook."""
    try:
        found = _razorpay().order.payments(payment.order_id, timeout=10)["items"]
    except Exception as error:
        log.warning("Razorpay status check failed: %s", type(error).__name__)
        raise PaymentUnavailable from error
    return any(record_payment(payment.order_id, entity) for entity in found if entity.get("status") == "captured")


def due_now(booking):
    """What the customer can pay next: (kind, rupees), or None."""
    return {
        "unpaid": (PreBookingPayment.FEE, booking.fee),
        "balance_due": (PreBookingPayment.BALANCE, booking.rest),
    }.get(state_of(booking))


def already_paid(booking) -> bool:
    """Has an order we opened earlier been paid without us hearing of it?"""
    due = due_now(booking)
    return bool(due) and any(ask_razorpay(p) for p in booking.payments.filter(kind=due[0], paid_at=None))


def open_order(booking_id):
    """The Razorpay Checkout details for whatever is due next, or None if nothing is."""
    with transaction.atomic():
        booking = PreBooking.objects.select_for_update().get(pk=booking_id)
        due = due_now(booking)
        if due is None:
            return None
        kind, amount = due
        payment = booking.payments.filter(kind=kind, paid_at=None).first()
        if payment is None or payment.amount != amount:
            try:
                order = _razorpay().order.create(data={
                    "amount": amount * 100,
                    "currency": "INR",
                    "receipt": f"{booking.code}-{kind}",
                    "payment_capture": 1,
                    "notes": {"booking": booking.code, "for": kind},
                }, timeout=15)
            except Exception as error:
                log.error("Razorpay order failed: %s", type(error).__name__)
                raise PaymentUnavailable from error
            payment = PreBookingPayment.objects.create(booking=booking, kind=kind, amount=amount, order_id=order["id"])
    checkout = {
        "key": settings.RAZORPAY_KEY_ID,
        "order_id": payment.order_id,
        "amount": amount * 100,
        "currency": "INR",
        "description": f"{booking.code}, size {booking.size}",
        "prefill": {"name": booking.name, "email": booking.email, "contact": f"+91{booking.phone}"},
    }
    if kind == PreBookingPayment.FEE:
        checkout["timeout"] = int(PAY_WITHIN.total_seconds())
    return checkout


@csrf_exempt
@require_POST
def razorpay_webhook(request):
    secret = settings.RAZORPAY_WEBHOOK_SECRET
    expected = hmac.new(secret.encode(), request.body, hashlib.sha256).hexdigest()
    given = request.headers.get("X-Razorpay-Signature", "")
    if not secret or not hmac.compare_digest(expected.encode(), given.encode()):
        return HttpResponse(status=400)
    try:
        entity = json.loads(request.body)["payload"]["payment"]["entity"]
        record_payment(entity["order_id"], entity)
    except (ValueError, KeyError, TypeError):
        pass  # an event that is not about a payment
    return HttpResponse(status=200)


# --- The customer's side ----------------------------------------------------

class BookingThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        # Cloudflare sets this one itself. X-Forwarded-For can be made up by the sender.
        ident = request.META.get("HTTP_CF_CONNECTING_IP") or request.META.get("REMOTE_ADDR")
        return self.cache_format % {"scope": self.scope, "ident": ident}


class BookingBurstThrottle(BookingThrottle):
    scope = "pre-booking-burst"
    rate = "15/min"


class BookingSustainedThrottle(BookingThrottle):
    scope = "pre-booking-sustained"
    rate = "100/hour"


class BookingReadThrottle(BookingThrottle):
    scope = "pre-booking-read"
    rate = "90/min"


def state_of(booking) -> str:
    if booking.refund:
        return "refund_due" if booking.refund == PreBooking.REFUND_DUE else "refunded"
    if booking.cancelled:
        return "cancelled"
    if not booking.fee_paid:
        return "unpaid"
    if booking.balance_paid:
        return "paid"
    return "balance_due" if booking.balance_open else "booked"


def reply(body, status=200):
    return Response(body, status=status, headers={"Cache-Control": "no-store"})


def clean(value, longest) -> str:
    """One tidy line, or '' when it is missing or too long."""
    text = " ".join(value.replace("\x00", "").split()) if isinstance(value, str) else ""
    return text if len(text) <= longest else ""


def body_of(request) -> dict:
    return request.data if isinstance(request.data, dict) else {}


def checkout_reply(booking, **details):
    """The token goes back even on failure, so trying again reuses the booking."""
    try:
        if booking.pk and already_paid(booking):
            return reply({"token": booking.token, "checkout": None})
        if state_of(booking) == "unpaid":
            problem = hold_place(booking, **details)
            if problem:
                return reply({"code": problem, **({"token": booking.token} if booking.pk else {})}, 409)
        checkout = open_order(booking.pk)
    except PaymentUnavailable:
        return reply({"code": "payment_unavailable", "token": booking.token}, 503)
    return reply({"token": booking.token, "checkout": checkout})


class PublicView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_throttles(self):
        if self.request.method == "POST":
            return [BookingBurstThrottle(), BookingSustainedThrottle()]
        return [BookingReadThrottle()]


class PreBookingView(PublicView):
    def get(self, request):
        gone = sold_out_sizes()
        return reply({"ok": True, "sold_out": len(gone) == len(SIZES), "sold_out_sizes": gone})

    def post(self, request):
        data = body_of(request)
        details = {
            "name": clean(data.get("name"), 120),
            "phone": normalise_phone(data.get("phone")),
            "email": clean(data.get("email"), 254),
            "size": data.get("size"),
        }
        if not details["name"]:
            return reply({"code": "invalid_name"}, 400)
        if not details["phone"]:
            return reply({"code": "invalid_phone"}, 400)
        try:
            validate_email(details["email"])
        except ValidationError:
            return reply({"code": "invalid_email"}, 400)
        if details["size"] not in SIZES:
            return reply({"code": "invalid_size"}, 400)

        # Same visitor changing their mind before paying: same booking.
        token = data.get("token")
        if isinstance(token, str) and token:
            unpaid = PreBooking.objects.filter(token=token, fee_paid=False, cancelled=False).first()
            if unpaid:
                return checkout_reply(unpaid, **details)

        if data.get("again") is not True and PreBooking.objects.filter(
            drop=DROP, phone=details["phone"], size=details["size"], fee_paid=True, cancelled=False, refund="",
        ).exists():
            return reply({"code": "already_booked"}, 409)
        return checkout_reply(PreBooking(drop=DROP, fee=FEE, balance=PRICE - FEE, delivery=DELIVERY), **details)


class BookingView(PublicView):
    def get(self, request, token):
        booking = get_object_or_404(PreBooking, token=token)
        # Also when cancelled: money can land after we cancelled.
        for payment in booking.payments.filter(paid_at=None):
            try:
                ask_razorpay(payment)
            except PaymentUnavailable:
                pass  # show what we know
        booking.refresh_from_db()
        state = state_of(booking)
        still_held = booking.held_until and booking.held_until > timezone.now()
        if state == "unpaid" and not still_held and booking.size in sold_out_sizes():
            state = "sold_out"
        return reply({
            "state": state,
            "code": booking.code,
            "name": booking.name,
            "size": booking.size,
            "fee": booking.fee,
            "balance": booking.balance,
            "delivery": booking.delivery,
        })


class BookingPayView(PublicView):
    def post(self, request, token):
        booking = get_object_or_404(PreBooking, token=token)
        if state_of(booking) == "balance_due":
            data = body_of(request)
            place = {
                "address": clean(data.get("address"), 300),
                "city": clean(data.get("city"), 80),
                "state": clean(data.get("state"), 80),
                "pincode": clean(data.get("pincode"), 7).replace(" ", ""),
            }
            if not re.fullmatch(r"[1-9][0-9]{5}", place["pincode"]):
                return reply({"code": "invalid_pincode"}, 400)
            for field in ("address", "city", "state"):
                if not place[field]:
                    return reply({"code": f"invalid_{field}"}, 400)
            PreBooking.objects.filter(pk=booking.pk).update(**place)
        return checkout_reply(booking)


class BookingReturnView(PublicView):
    """Instagram and other in-app browsers cannot run Razorpay's popup, so it posts them here."""

    def post(self, request, token):
        booking = get_object_or_404(PreBooking, token=token)
        failed = "error[code]" in request.data
        return HttpResponseRedirect(booking.link + ("" if failed else "?confirming=1"))
