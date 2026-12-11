"""
WhatsApp Cloud API client for Guild broadcast drops.

Usage:
    from store.whatsapp import wa

    # Send a pre-approved template to one number
    wa.send_template("+919876543210", "new_drop", language="en", components=[
        {"type": "body", "parameters": [
            {"type": "text", "text": "Archive Varsity Jacket"},
            {"type": "text", "text": "2,499"},
        ]},
    ])

    # Broadcast a template to many numbers (batches of 200)
    results = wa.broadcast("new_drop", phones=["+91...", ...], language="en", components=[...])
"""

import logging
import time
from dataclasses import dataclass, field

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

BATCH_SIZE = 200  # Meta recommends ≤200 per batch for marketing messages
BATCH_DELAY = 2   # seconds between batches (rate-limit courtesy)


@dataclass
class SendResult:
    phone: str
    success: bool
    message_id: str | None = None
    error: str | None = None


@dataclass
class BroadcastResult:
    total: int = 0
    sent: int = 0
    failed: int = 0
    results: list[SendResult] = field(default_factory=list)


class WhatsAppClient:
    """Thin wrapper around the Meta WhatsApp Cloud API."""

    def __init__(self):
        self.token = settings.WHATSAPP_ACCESS_TOKEN
        self.phone_id = settings.WHATSAPP_PHONE_NUMBER_ID
        self.api_version = getattr(settings, "WHATSAPP_API_VERSION", "v23.0")
        self.base_url = f"https://graph.facebook.com/{self.api_version}/{self.phone_id}"

    @property
    def configured(self) -> bool:
        return bool(self.token and self.phone_id)

    def _headers(self) -> dict:
        return {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
        }

    def send_template(
        self,
        to: str,
        template_name: str,
        language: str = "en",
        components: list[dict] | None = None,
    ) -> SendResult:
        """Send a single template message. `to` must be E.164 (e.g. +919876543210)."""
        if not self.configured:
            return SendResult(phone=to, success=False, error="WhatsApp API not configured")

        # Strip + prefix — the API wants digits only
        phone = to.lstrip("+")

        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": phone,
            "type": "template",
            "template": {
                "name": template_name,
                "language": {"code": language},
            },
        }
        if components:
            payload["template"]["components"] = components

        try:
            resp = requests.post(
                f"{self.base_url}/messages",
                headers=self._headers(),
                json=payload,
                timeout=15,
            )
            data = resp.json()

            if resp.ok and "messages" in data:
                msg_id = data["messages"][0].get("id", "")
                return SendResult(phone=to, success=True, message_id=msg_id)

            error_msg = data.get("error", {}).get("message", resp.text[:200])
            logger.warning("WhatsApp send failed to %s: %s", to, error_msg)
            return SendResult(phone=to, success=False, error=error_msg)

        except requests.RequestException as exc:
            logger.error("WhatsApp request error to %s: %s", to, exc)
            return SendResult(phone=to, success=False, error=str(exc))

    def broadcast(
        self,
        template_name: str,
        phones: list[str],
        language: str = "en",
        components: list[dict] | None = None,
    ) -> BroadcastResult:
        """
        Send a template to a list of phones in batches of BATCH_SIZE.
        Returns aggregated results.
        """
        result = BroadcastResult(total=len(phones))

        for i in range(0, len(phones), BATCH_SIZE):
            batch = phones[i : i + BATCH_SIZE]

            for phone in batch:
                sr = self.send_template(phone, template_name, language, components)
                result.results.append(sr)
                if sr.success:
                    result.sent += 1
                else:
                    result.failed += 1

            # Pause between batches to stay within rate limits
            if i + BATCH_SIZE < len(phones):
                logger.info(
                    "WhatsApp broadcast: sent batch %d–%d, pausing %ds",
                    i + 1, i + len(batch), BATCH_DELAY,
                )
                time.sleep(BATCH_DELAY)

        logger.info(
            "WhatsApp broadcast '%s': %d sent, %d failed out of %d",
            template_name, result.sent, result.failed, result.total,
        )
        return result

    def send_text(self, to: str, body: str) -> SendResult:
        """
        Send a free-form text message (only works within 24h customer service window).
        """
        if not self.configured:
            return SendResult(phone=to, success=False, error="WhatsApp API not configured")

        phone = to.lstrip("+")
        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": phone,
            "type": "text",
            "text": {"body": body},
        }

        try:
            resp = requests.post(
                f"{self.base_url}/messages",
                headers=self._headers(),
                json=payload,
                timeout=15,
            )
            data = resp.json()
            if resp.ok and "messages" in data:
                return SendResult(phone=to, success=True, message_id=data["messages"][0].get("id"))
            error_msg = data.get("error", {}).get("message", resp.text[:200])
            return SendResult(phone=to, success=False, error=error_msg)
        except requests.RequestException as exc:
            return SendResult(phone=to, success=False, error=str(exc))


# Singleton — import `wa` from anywhere
wa = WhatsAppClient()
