"""
Golden Ticket numbers.

GET  /api/golden-ticket/                  -> {"ok": true}, wakes a sleeping server
POST /api/golden-ticket/ {"phone": "..."} -> {"ticket_number": 1234}

The phone travels in the POST body only, so it never reaches a URL or an access
log. Nothing about the customer except their ticket number is ever returned.
"""

import csv
import io
import re
import unicodedata

from django.db import transaction
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView

from .models import GoldenTicket


def normalise_phone(raw) -> str | None:
    """'+91 98765 43210', '098765-43210' and '9876543210' all give '9876543210'."""
    if not isinstance(raw, str) or len(raw) > 40:
        return None
    text = unicodedata.normalize("NFKC", raw)
    if any(ch.isalpha() for ch in text):
        return None
    digits = "".join(str(unicodedata.digit(ch)) for ch in text if ch.isdecimal()).lstrip("0")
    if len(digits) > 10 and digits.startswith("91"):
        digits = digits[2:].lstrip("0")
    return digits if re.fullmatch(r"[6-9][0-9]{9}", digits) else None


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


def import_customers(csv_text: str) -> dict:
    """
    Add customers from a CSV: the Google Contacts export we already have, or any
    file with phone and name columns. Safe to repeat: people already on the list
    keep their number. Bad rows are reported by row number, never by content.
    """
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    columns = {(c or "").strip().lower(): c for c in reader.fieldnames or []}
    phone_col = next((columns[c] for c in ("phone", "phone 1 - value") if c in columns), None)
    name_cols = [columns[c] for c in ("name", "first name", "middle name", "last name") if c in columns]
    if phone_col is None:
        raise ValueError("No phone column found. Expected 'phone' or 'Phone 1 - Value'.")

    added, already, bad_rows = 0, 0, []
    with transaction.atomic():
        for row_number, row in enumerate(reader, start=2):
            phone = normalise_phone(row.get(phone_col) or "")
            if not phone:
                bad_rows.append(row_number)
                continue
            if GoldenTicket.objects.filter(phone=phone).exists():
                already += 1
                continue
            name = " ".join(filter(None, ((row.get(c) or "").strip() for c in name_cols)))
            # "Gold " is only the label we put in front of saved contacts.
            GoldenTicket.objects.create(phone=phone, name=re.sub(r"^Gold\s+", "", name)[:120])
            added += 1
    return {"added": added, "already": already, "bad_rows": bad_rows}
