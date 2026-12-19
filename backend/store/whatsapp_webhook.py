"""
WhatsApp Cloud API webhook.

GET  /api/whatsapp/webhook/  -> Meta's one-time verification handshake
POST /api/whatsapp/webhook/  -> inbound messages + delivery statuses

Handles:
  * "Stop offers" button / STOP / UNSUBSCRIBE text  -> BroadcastContact.opted_in = False
  * Any other inbound text (e.g. "Hi Guild, add me to drops") -> contact created/re-opted in
"""

import hashlib
import hmac
import json
import logging

from django.conf import settings
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt

from .models import BroadcastContact

logger = logging.getLogger(__name__)

STOP_WORDS = {"stop", "stop offers", "unsubscribe", "cancel", "optout", "opt out"}


def _valid_signature(request) -> bool:
    secret = getattr(settings, "WHATSAPP_APP_SECRET", "")
    if not secret:
        return True  # signature check is optional until the secret is configured
    header = request.headers.get("X-Hub-Signature-256", "")
    expected = "sha256=" + hmac.new(secret.encode(), request.body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(header, expected)


def _message_text(msg: dict) -> str:
    kind = msg.get("type")
    if kind == "text":
        return msg.get("text", {}).get("body", "")
    if kind == "button":
        return msg.get("button", {}).get("text", "")
    if kind == "interactive":
        inter = msg.get("interactive", {})
        return (inter.get("button_reply") or inter.get("list_reply") or {}).get("title", "")
    return ""


def _handle_message(msg: dict, profile_name: str) -> None:
    phone = "+" + msg.get("from", "").lstrip("+")
    if len(phone) < 8:
        return
    text = _message_text(msg).strip().lower()
    contact, _ = BroadcastContact.objects.get_or_create(
        phone=phone, defaults={"name": profile_name, "opted_in": True}
    )
    if text in STOP_WORDS:
        if contact.opted_in:
            contact.opted_in = False
            contact.save(update_fields=["opted_in", "updated_at"])
        logger.info("WhatsApp opt-out: %s", phone)
    elif text and not contact.opted_in:
        # They messaged us first, which counts as fresh opt-in.
        contact.opted_in = True
        contact.save(update_fields=["opted_in", "updated_at"])
        logger.info("WhatsApp opt-in: %s", phone)


@csrf_exempt
def whatsapp_webhook(request):
    if request.method == "GET":
        token = getattr(settings, "WHATSAPP_VERIFY_TOKEN", "")
        if (
            token
            and request.GET.get("hub.mode") == "subscribe"
            and hmac.compare_digest(request.GET.get("hub.verify_token", ""), token)
        ):
            return HttpResponse(request.GET.get("hub.challenge", ""), content_type="text/plain")
        return HttpResponse("Forbidden", status=403)

    if request.method == "POST":
        if not _valid_signature(request):
            return HttpResponse("Bad signature", status=403)
        try:
            payload = json.loads(request.body or b"{}")
        except ValueError:
            return HttpResponse("Bad JSON", status=400)

        for entry in payload.get("entry", []):
            for change in entry.get("changes", []):
                value = change.get("value", {})
                names = {c.get("wa_id"): c.get("profile", {}).get("name", "") for c in value.get("contacts", [])}
                for msg in value.get("messages", []):
                    try:
                        _handle_message(msg, names.get(msg.get("from"), ""))
                    except Exception:
                        logger.exception("WhatsApp webhook message error")
                for st in value.get("statuses", []):
                    if st.get("status") == "failed":
                        logger.warning("WhatsApp delivery failed: %s", st.get("errors"))
        return HttpResponse("ok")  # always 200 so Meta doesn't retry

    return HttpResponse(status=405)
