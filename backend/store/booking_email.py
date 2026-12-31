"""
Every email Guild sends to a customer, through Resend's web API (Render's free
plan blocks SMTP). A failed email is logged and never stops a booking or a payment.

Sent by themselves, when Razorpay confirms money: fee_paid, balance_paid, refund_due.
Sent only when a person chooses it in the admin: balance_due, shipped, cancelled,
cancelled_by_guild, refunded, and the reply to a contact message.

The look is templates/email/guild.html, its pictures are in static/store/email/.
"""

import logging

import requests
from django.conf import settings
from django.template.loader import render_to_string

log = logging.getLogger(__name__)

INSTAGRAM = "https://www.instagram.com/guildstore.on1ine"  # the digit 1 is right
DM = "Message us on Instagram"
SEE = "See your booking"

# kind -> subject, headline, text, button. Founder, 2026-12-30: the booking fee is
# kept when the customer cancels ("cancelled"), and refunded when Guild cancels,
# oversells or cannot deliver ("cancelled_by_guild", "refund_due"). There is no
# ready date yet, so promise none.
EMAILS = {
    "fee_paid": (
        "You're pre-booked: {code}",
        "It's yours.",
        "We have your ₹{fee:,}. One Sinful White in size {size} is held under your name. "
        "When the shirts are ready we send you a link to pay the remaining ₹{rest:,}{with_delivery} and tell us where to deliver it.",
        SEE,
    ),
    "balance_due": (
        "Your Sinful White is ready: {code}",
        "It's ready.",
        "Your Sinful White in size {size} is ready. Pay the remaining ₹{rest:,}{with_delivery} and add your delivery address, and we send it out.",
        "Pay ₹{rest:,}",
    ),
    "balance_paid": (
        "Paid in full: {code}",
        "Paid in full.",
        "We have your ₹{rest:,}{with_delivery}. Your Sinful White in size {size} goes to: {place}. "
        "If that address is wrong, message us on Instagram now: @guildstore.on1ine.",
        SEE,
    ),
    "shipped": (
        "Your Sinful White is on its way: {code}",
        "It left the house.",
        "Your Sinful White in size {size} is with the courier{going_to}.",
        SEE,
    ),
    "cancelled": (
        "Booking cancelled: {code}",
        "Cancelled.",
        "You cancelled your booking for one Sinful White in size {size}, so the shirt is no longer held for you. "
        "The ₹{fee:,} booking fee is not refunded when you cancel. {the_rest}"
        "If you did not ask for this, message us on Instagram.",
        DM,
    ),
    "cancelled_by_guild": (
        "We cancelled your booking: {code}",
        "We had to cancel.",
        "We cancelled your booking for one Sinful White in size {size}. "
        "We are sending your ₹{paid:,} back and will email you when it is sent.",
        SEE,
    ),
    "refund_due": (
        "No shirt left for your payment: {code}",
        "Sold out.",
        "Your ₹{latest:,} reached us, but there is no Sinful White left to hold for you. "
        "We are sending that ₹{latest:,} back and will email you when it is sent.",
        SEE,
    ),
    "refund_due_cancelled": (
        "We are returning your payment: {code}",
        "Not needed.",
        "Your ₹{latest:,} reached us after this booking was cancelled, so no shirt is held for it. "
        "We are sending that ₹{latest:,} back and will email you when it is sent.",
        SEE,
    ),
    "refunded": (
        "Your money is on its way back: {code}",
        "Sent back.",
        "We have sent your ₹{refund:,} back. Banks can take a few days to show it. "
        "If it does not arrive, message us on Instagram: @guildstore.on1ine.",
        SEE,
    ),
}
WITH_SHIRT = {"fee_paid", "balance_due", "balance_paid", "shipped"}


def _message(to, name, subject, headline, text, button, url, *, rows=(), quote="", shirt=False, private=False):
    parts = [f"{name},\n{text}"]
    if quote:
        parts.append("You wrote:\n" + "\n".join(f"> {line}" for line in quote.splitlines()))
    if rows:
        parts.append("\n".join(f"{label}: {value}" for label, value in rows))
    parts.append(f"{button}: {url}")
    if private:
        parts.append("Your booking link is only for you, so don't share it.")
    parts.append("Questions? Message @guildstore.on1ine on Instagram.\nGuild Fashion Store, Star Plaza, Kinnigoli")
    return {
        "from": settings.BOOKING_FROM_EMAIL,
        "to": [to],
        "subject": subject,
        "html": render_to_string("email/guild.html", {
            "subject": subject, "preview": text[:140], "headline": headline, "name": name, "text": text, "quote": quote,
            "rows": rows, "button": button, "url": url, "shirt": shirt, "private": private,
            "images": settings.EMAIL_IMAGES_URL, "instagram": INSTAGRAM,
        }),
        "text": "\n\n".join(parts),
    }


def _booking_message(booking, kind):
    if kind == "refund_due" and booking.cancelled:
        kind = "refund_due_cancelled"
    place = ", ".join(filter(None, (booking.address, booking.city, f"{booking.state} {booking.pincode}".strip())))
    values = {
        "code": booking.code, "size": booking.size, "fee": booking.fee, "rest": booking.rest, "place": place,
        "with_delivery": f" (₹{booking.delivery:,} delivery included)" if booking.delivery else "",
        "going_to": f", going to: {place}" if booking.address else "",
        "the_rest": f"We are sending the other ₹{booking.paid_total - booking.fee:,} you paid back and will email you when it is sent. " if booking.balance_paid else "",
        "paid": booking.paid_total, "refund": booking.refund_total,
        "latest": booking.latest_payment if kind.startswith("refund_due") else 0,
    }
    subject, headline, text, button = (part.format(**values) for part in EMAILS[kind])
    rows = [("Booking number", booking.code), ("Size", booking.size)]
    url = INSTAGRAM if button == DM else booking.link
    if kind == "fee_paid":
        rows += [("Paid", f"₹{booking.fee:,}"), ("Later, when it's ready", f"₹{booking.rest:,}")]
    elif kind == "shipped":
        rows += [("Courier", booking.courier), ("Tracking number", booking.tracking_number)]
        if booking.tracking_url:
            button, url = "Track your shirt", booking.tracking_url
    return _message(
        booking.email, booking.name, subject, headline, text, button, url,
        rows=rows, shirt=kind in WITH_SHIRT, private=url == booking.link,
    )


def _send(messages) -> list[bool]:
    """For each message, whether Resend accepted it."""
    if not settings.RESEND_API_KEY:
        if messages:
            log.warning("RESEND_API_KEY is not set: %d emails not sent", len(messages))
        return [False] * len(messages)
    accepted = []
    for start in range(0, len(messages), 100):  # Resend takes 100 at a time
        batch = messages[start:start + 100]
        try:
            requests.post(
                "https://api.resend.com/emails/batch",
                json=batch,
                headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
                timeout=10,
            ).raise_for_status()
            accepted += [True] * len(batch)
        except requests.RequestException as error:
            log.error("Emails failed: %s", getattr(error.response, "status_code", type(error).__name__))
            accepted += [False] * len(batch)
    return accepted


def send_booking_emails(bookings, kind) -> list:
    """The bookings whose email Resend accepted."""
    try:
        bookings = [b for b in bookings if b.email]
        accepted = _send([_booking_message(b, kind) for b in bookings])
    except Exception as error:  # a broken template must not break a payment
        log.error("Booking emails could not be made: %s", type(error).__name__)
        return []
    return [b for b, ok in zip(bookings, accepted) if ok]


def send_contact_reply(query) -> bool:
    message = _message(
        query.email, query.name, "Guild answered your message", "We read it.", query.reply, DM, INSTAGRAM, quote=query.query,
    )
    return _send([message])[0]
