"""
The Instagram Live draw.

GET  /api/golden-ticket/draw/ -> every ticket/phone pair and the winning ticket
POST /api/golden-ticket/draw/ {"phone": "..."} -> one-time winner setup

Only specifically allowed phones can be set up. Their digests live here instead
of the phone numbers themselves, because this repository is public. Setup adds a
phone to the eligible customers when it is not already listed. Every draw then
gets the same winner; there is no random choice on the server.
"""

import hashlib
import hmac

from django.db import IntegrityError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import GoldenTicket
from .phone import normalise_phone
from .views import TicketBurstThrottle, TicketSustainedThrottle

# sha256("guild-golden-ticket-live-draw:" + an allowed phone).
_WINNER_PHONE_DIGEST = "25c87d7a085fdd738de736bfb362cbc3cc4f483299faaacdf75e01a46d92173b"
_SETUP_PHONE_DIGESTS = {
    _WINNER_PHONE_DIGEST,
    # A customer whose ticket was sent after the Live.
    "4518adeefb6dabb852497996db037d41cedfcb5a311bbe58dcebebe46190a45a",
}
_NO_STORE = {"Cache-Control": "no-store"}


def _digest(phone: str) -> str:
    return hashlib.sha256(f"guild-golden-ticket-live-draw:{phone}".encode()).hexdigest()


def _is_winner(phone: str) -> bool:
    return hmac.compare_digest(_digest(phone), _WINNER_PHONE_DIGEST)


def _can_set_up(phone: str) -> bool:
    digest = _digest(phone)
    return any(hmac.compare_digest(digest, allowed) for allowed in _SETUP_PHONE_DIGESTS)


def _listed_tickets():
    return list(
        GoldenTicket.objects.exclude(phone=None)
        .order_by("number")
        .values("number", "phone")
    )


def _find_winner(tickets):
    return next((ticket for ticket in tickets if _is_winner(ticket["phone"])), None)


class GoldenTicketDrawView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_throttles(self):
        if self.request.method != "POST":
            return []
        return [TicketBurstThrottle(), TicketSustainedThrottle()]

    def get(self, request):
        tickets = _listed_tickets()
        winner = _find_winner(tickets)
        if winner is None:
            return Response({"code": "draw_not_ready"}, status=503, headers=_NO_STORE)
        return Response({"tickets": tickets, "winner": winner}, headers=_NO_STORE)

    def post(self, request):
        data = request.data if isinstance(request.data, dict) else {}
        phone = normalise_phone(data.get("phone"))
        if not phone:
            return Response({"code": "invalid_phone"}, status=400, headers=_NO_STORE)
        if not _can_set_up(phone):
            return Response({"code": "not_the_winner"}, status=403, headers=_NO_STORE)

        ticket = GoldenTicket.objects.filter(phone=phone).only("number").first()
        if ticket is None:
            try:
                ticket = GoldenTicket.objects.create(phone=phone)
            except IntegrityError:
                # Two setup requests arriving together still create only one.
                ticket = GoldenTicket.objects.get(phone=phone)
        return Response({"ok": True, "ticket_number": ticket.number}, headers=_NO_STORE)
