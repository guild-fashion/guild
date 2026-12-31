"""
Import broadcast contacts from a CSV file.

Usage:
    python manage.py import_contacts contacts.csv
    python manage.py import_contacts contacts.csv --tag=launch-day
    python manage.py import_contacts contacts.csv --tag=vip --dry-run

CSV format (header row required):
    phone,name
    +919876543210,Arun Kumar
    +919876543211,Priya Shetty

The phone column is required. Name is optional.
Duplicates (by phone) are skipped.
"""

import csv
import re
from django.core.management.base import BaseCommand
from store.models import BroadcastContact


class Command(BaseCommand):
    help = "Import WhatsApp broadcast contacts from a CSV file"

    def add_arguments(self, parser):
        parser.add_argument("csv_file", help="Path to CSV file with phone,name columns")
        parser.add_argument("--tag", default="", help="Tag to apply to all imported contacts")
        parser.add_argument("--dry-run", action="store_true", help="Preview without saving")

    def handle(self, *args, **options):
        path = options["csv_file"]
        tag = options["tag"].strip()
        dry = options["dry_run"]

        phone_re = re.compile(r"^\+?\d{10,15}$")
        created = 0
        skipped = 0
        invalid = 0

        with open(path, newline="", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                phone = row.get("phone", "").strip()
                name = row.get("name", "").strip()

                # Normalise: ensure + prefix
                if phone and not phone.startswith("+"):
                    phone = f"+{phone}"

                if not phone_re.match(phone):
                    self.stderr.write(f"  INVALID: {phone!r}")
                    invalid += 1
                    continue

                if BroadcastContact.objects.filter(phone=phone).exists():
                    skipped += 1
                    continue

                if not dry:
                    obj = BroadcastContact(phone=phone, name=name, tags=tag)
                    obj.save()

                created += 1

        verb = "Would create" if dry else "Created"
        self.stdout.write(
            self.style.SUCCESS(
                f"{verb} {created} contacts, skipped {skipped} duplicates, {invalid} invalid."
            )
        )
