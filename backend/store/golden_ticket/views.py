"""
Golden Ticket numbers.

GET  /api/golden-ticket/                  -> {"ok": true}, wakes a sleeping server
POST /api/golden-ticket/ {"phone": "..."} -> {"ticket_number": 1234}

The phone travels in the POST body only, so it never reaches a URL or an access
log. Nothing about the customer except their ticket number is ever returned.
"""

from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from .models import GoldenTicket
from .phone import normalise_phone


class _TicketThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        # Cloudflare (in front of Render) overwrites this header, so a caller
        # cannot fake it the way they can X-Forwarded-For.
        ip = request.META.get("HTTP_CF_CONNECTING_IP") or request.META.get("REMOTE_ADDR", "")
        return self.cache_format % {"scope": self.scope, "ident": ip}


# Generous enough for many customers sharing one mobile-network address.
class TicketBurstThrottle(_TicketThrottle):
    scope = "golden-ticket-burst"
    rate = "15/min"


class TicketSustainedThrottle(_TicketThrottle):
    scope = "golden-ticket-sustained"
    rate = "100/hour"


class GoldenTicketView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_throttles(self):
        if self.request.method != "POST":
            return []
        return [TicketBurstThrottle(), TicketSustainedThrottle()]

    def get(self, request):
        return Response({"ok": True}, headers={"Cache-Control": "no-store"})

    def post(self, request):
        no_store = {"Cache-Control": "no-store"}
        data = request.data if isinstance(request.data, dict) else {}
        phone = normalise_phone(data.get("phone"))
        if not phone:
            return Response({"code": "invalid_phone"}, status=400, headers=no_store)
        ticket = GoldenTicket.objects.filter(phone=phone).only("number", "claimed_at").first()
        if ticket is None:
            return Response({"code": "not_listed"}, status=404, headers=no_store)
        if ticket.claimed_at is None:
            GoldenTicket.objects.filter(pk=ticket.pk, claimed_at=None).update(claimed_at=timezone.now())
        return Response({"ticket_number": ticket.number}, headers=no_store)
