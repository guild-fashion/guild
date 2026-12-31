from django.db import models

from .phone import normalise_phone


class GoldenTicket(models.Model):
    """
    One eligible customer and their permanent ticket number. The number is
    given when the customer is added, so the website only ever looks it up.
    """
    NUMBERS = range(1000, 10000)

    number = models.PositiveSmallIntegerField(unique=True, editable=False)
    phone = models.CharField(
        max_length=20, unique=True, null=True, blank=True,
        help_text="The customer's mobile number. Any usual way of writing it works.",
    )
    name = models.CharField(max_length=120, blank=True, default="")
    claimed_at = models.DateTimeField(
        "seen on website", null=True, blank=True, editable=False,
        help_text="First time the customer got this number on the website.",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name", "number"]

    def __str__(self):
        return f"No. {self.number}"

    def clean(self):
        from django.core.exceptions import ValidationError
        if self.phone:
            phone = normalise_phone(self.phone)
            if not phone:
                raise ValidationError({"phone": "This is not a 10-digit Indian mobile number."})
            self.phone = phone
        else:
            self.phone = None

    def save(self, *args, **kwargs):
        if self.number is not None:
            return super().save(*args, **kwargs)
        import secrets
        from django.db import IntegrityError, transaction
        for _ in range(50):
            # Pick from the free ones: a failed insert would put the phone in
            # the database's error log. The retry covers two adds at once.
            taken = set(GoldenTicket.objects.values_list("number", flat=True))
            self.number = secrets.choice([n for n in self.NUMBERS if n not in taken])
            try:
                with transaction.atomic():
                    return super().save(*args, **kwargs)
            except IntegrityError:
                clash = GoldenTicket.objects.filter(number=self.number).exists()
                self.number = None
                if not clash:
                    raise  # something else is wrong, e.g. the phone is already listed
        raise RuntimeError("Could not find a free ticket number")
