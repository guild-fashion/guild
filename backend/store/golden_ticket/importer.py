import csv
import io
import re

from django.db import transaction

from .models import GoldenTicket
from .phone import normalise_phone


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
