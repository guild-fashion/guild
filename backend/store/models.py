from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    ROLE_CHOICES = (
        ('developer', 'Developer'),
        ('admin', 'Store Owner'),
        ('customer', 'Customer'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='customer')
    phone_number = models.CharField(max_length=20, blank=True, null=True)

class Address(models.Model):
    ADDRESS_TYPE_CHOICES = (
        ('home', 'Home'),
        ('work', 'Work'),
        ('other', 'Other'),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='addresses')
    full_name = models.CharField(max_length=255)
    phone_number = models.CharField(max_length=20)
    house_name = models.CharField(max_length=255)
    street_area = models.CharField(max_length=255)
    landmark = models.CharField(max_length=255, blank=True, null=True)
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    country = models.CharField(max_length=100, default='India')
    pincode = models.CharField(max_length=20)
    address_type = models.CharField(max_length=10, choices=ADDRESS_TYPE_CHOICES, default='home')
    is_default = models.BooleanField(default=False)

    def save(self, *args, **kwargs):
        if self.is_default:
            Address.objects.filter(user=self.user).exclude(pk=self.pk).update(is_default=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.full_name} - {self.address_type} ({self.pincode})"

class Category(models.Model):
    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    is_womens = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True)
    is_returnable = models.BooleanField(default=True)
    is_exchangeable = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Categories'

    def __str__(self):
        return self.name

class Product(models.Model):
    name = models.CharField(max_length=200)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name='products')
    price = models.DecimalField(max_digits=10, decimal_places=2) # Selling Price
    actual_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00) # MRP / Original Price
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    description = models.TextField()
    image = models.ImageField(upload_to='products/', blank=True, null=True)
    stock = models.PositiveIntegerField(default=0)
    sizes = models.CharField(max_length=50, default='S,M,L,XL')
    is_returnable = models.BooleanField(default=True)
    is_exchangeable = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

class ProductSize(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    size = models.CharField(max_length=20)
    quantity = models.PositiveIntegerField(default=0)
    price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True) # Optional override
    weight = models.DecimalField(max_digits=10, decimal_places=2, default=0.00) # In grams
    length = models.DecimalField(max_digits=5, decimal_places=2, default=0.00) # In cm
    width = models.DecimalField(max_digits=5, decimal_places=2, default=0.00) # In cm
    height = models.DecimalField(max_digits=5, decimal_places=2, default=0.00) # In cm

    def __str__(self):
        return f"{self.product.name} - {self.size}"

class MatchingOutfit(models.Model):
    # Requirement: "While adding a shirt, admin can link matching pants"
    # So shirt is the source, pant is the target.
    shirt = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='suggested_bottoms')
    bottom = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='suggested_for_shirts')

    def __str__(self):
        return f"{self.shirt.name} -> {self.bottom.name}"

class Order(models.Model):
    STATUS_CHOICES = (
        ('placed', 'Placed'),
        ('shipped', 'Shipped'),
        ('delivered', 'Delivered'),
        ('return_requested', 'Return Requested'),
        ('returned', 'Returned'),
        ('return_rejected', 'Return Rejected'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='orders')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='placed')
    created_at = models.DateTimeField(auto_now_add=True)
    total_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_cost = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    shipping_state = models.CharField(max_length=100, blank=True, null=True)
    shipping_city = models.CharField(max_length=100, blank=True, null=True)
    shipping_name = models.CharField(max_length=255, blank=True, null=True)
    shipping_address = models.TextField(blank=True, null=True)
    shipping_pincode = models.CharField(max_length=20, blank=True, null=True)
    shipping_phone = models.CharField(max_length=20, blank=True, null=True)
    
    # Shiprocket Integration Fields
    shiprocket_order_id = models.CharField(max_length=100, blank=True, null=True)
    shipment_id = models.CharField(max_length=100, blank=True, null=True)
    awb_code = models.CharField(max_length=100, blank=True, null=True)
    delivered_at = models.DateTimeField(blank=True, null=True)

    # Order Cancellation & Refund Fields
    refund_transaction_id = models.CharField(max_length=100, blank=True, null=True)
    refund_amount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    refund_status = models.CharField(max_length=50, blank=True, null=True)
    refunded_at = models.DateTimeField(blank=True, null=True)
    cancellation_reason = models.TextField(blank=True, null=True)
    refund_gateway_response = models.JSONField(blank=True, null=True)

    def __str__(self):
        return f"Order #{self.id} - {self.user.username}"

class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    size = models.CharField(max_length=10, blank=True, null=True)

    def __str__(self):
        return f"{self.quantity} x {self.product.name}"

class Transaction(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='transactions')
    payment_id = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    razorpay_order_id = models.CharField(max_length=100, blank=True, null=True)
    razorpay_payment_id = models.CharField(max_length=100, blank=True, null=True)
    razorpay_signature = models.CharField(max_length=200, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Tx {self.payment_id} - ${self.amount}"

class Cart(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='cart')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Cart of {self.user.username}"

class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    size = models.CharField(max_length=10, blank=True, null=True) 

    def __str__(self):
        return f"{self.quantity} x {self.product.name} ({self.size})"

    @property
    def total_price(self):
        return self.product.price * self.quantity

class ReturnRequest(models.Model):
    REASON_CHOICES = (
        ('size', 'Size Issue'),
        ('damaged', 'Damaged Product'),
        ('not_liked', 'Do Not Like It'),
        ('other', 'Other'),
    )
    STATUS_CHOICES = (
        ('pending', 'Pending Approval'),
        ('approved', 'Return Approved'),
        ('rejected', 'Return Rejected'),
    )
    
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='return_request')
    reason = models.CharField(max_length=20, choices=REASON_CHOICES)
    description = models.TextField(blank=True, null=True)
    image = models.ImageField(upload_to='returns/', blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Return for Order #{self.order.id} - {self.status}"

class ContactQuery(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    query = models.TextField()
    is_resolved = models.BooleanField(default=False)
    reply = models.TextField(blank=True, default="", help_text='Write the answer and save. It is only emailed when you use "Email the reply" on the list.')
    replied_at = models.DateTimeField("reply emailed at", null=True, blank=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Query from {self.name} - {self.email}"

class OrderItemShipmentProof(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='shipment_proofs')
    order_item = models.ForeignKey(OrderItem, on_delete=models.CASCADE, related_name='shipment_proofs')
    image = models.ImageField(upload_to='shipment_proofs/', blank=True, null=True)
    video = models.FileField(upload_to='shipment_proof_videos/', blank=True, null=True)
    uploaded_by_admin = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    notes = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"Proof for Order #{self.order.id} - Item {self.order_item.id}"

class ReturnPolicyConfig(models.Model):
    return_window_days = models.PositiveIntegerField(default=7)
    exchange_window_days = models.PositiveIntegerField(default=7)
    reasons = models.TextField(default="Size Issue, Damaged Product, Do Not Like It, Wrong Item, Other")
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(id=1)
        return obj

    def __str__(self):
        return f"Return Policy ({self.return_window_days} days)"

class StockReservation(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='stock_reservations')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    size = models.CharField(max_length=20)
    quantity = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    def __str__(self):
        return f"Reservation for {self.user.username} - {self.product.name} ({self.size}) x {self.quantity}"

class OrderReturnRequest(models.Model):
    STATUS_CHOICES = (
        ('requested', 'Requested'),
        ('approved', 'Approved'),
        ('pickup_scheduled', 'Pickup Scheduled'),
        ('picked_up', 'Picked Up'),
        ('refunded', 'Refunded'),
        ('replacement_shipped', 'Replacement Shipped'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
    )
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='multi_return_requests')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='multi_return_requests')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='requested')
    admin_notes = models.TextField(blank=True, null=True)
    shiprocket_order_id = models.CharField(max_length=100, blank=True, null=True)
    shipment_id = models.CharField(max_length=100, blank=True, null=True)
    awb_code = models.CharField(max_length=100, blank=True, null=True)
    courier_name = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Return Request #{self.id} for Order #{self.order.id} ({self.status})"

class OrderReturnRequestItem(models.Model):
    REQUEST_TYPE_CHOICES = (
        ('return', 'Return & Refund'),
        ('exchange', 'Size Exchange'),
        ('replacement', 'Replacement'),
    )
    request = models.ForeignKey(OrderReturnRequest, on_delete=models.CASCADE, related_name='items')
    order_item = models.ForeignKey(OrderItem, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    request_type = models.CharField(max_length=20, choices=REQUEST_TYPE_CHOICES, default='return')
    reason = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    image = models.ImageField(upload_to='return_proofs/', blank=True, null=True)
    exchange_size = models.CharField(max_length=20, blank=True, null=True)

    def __str__(self):
        return f"RequestItem #{self.id} ({self.request_type}) - {self.order_item.product.name}"

class InventoryAuditLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='inventory_logs')
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=50) # manual_adjust, order_fulfillment, return_restock
    size = models.CharField(max_length=20, blank=True, null=True)
    quantity = models.IntegerField() # positive for addition, negative for deduction
    notes = models.TextField(blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Inventory Log #{self.id} - {self.product.name} ({self.action}): {self.quantity}"


# ---------------------------------------------------------------------------
# WhatsApp Broadcast
# ---------------------------------------------------------------------------

class BroadcastContact(models.Model):
    """A phone number on the broadcast list. May or may not be a registered User."""
    phone = models.CharField(max_length=20, unique=True, help_text="E.164 format, e.g. +919876543210")
    name = models.CharField(max_length=120, blank=True, default="")
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="broadcast_contact")
    opted_in = models.BooleanField(default=True, help_text="False = unsubscribed, do not message")
    tags = models.CharField(max_length=255, blank=True, default="", help_text="Comma-separated tags for segmentation, e.g. 'vip,kinnigoli,launch-day'")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        label = self.name or self.phone
        return f"{label} ({'opted-in' if self.opted_in else 'opted-out'})"

    def tag_list(self) -> list[str]:
        return [t.strip() for t in self.tags.split(",") if t.strip()]


class Broadcast(models.Model):
    """Log of a broadcast sent via WhatsApp Cloud API."""
    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("sending", "Sending"),
        ("sent", "Sent"),
        ("failed", "Failed"),
    ]
    name = models.CharField(max_length=200, help_text="Internal label, e.g. 'Varsity Jacket Drop — Dec 2026'")
    template_name = models.CharField(max_length=100, help_text="Exact name of the approved WhatsApp template")
    template_language = models.CharField(max_length=10, default="en")
    template_params = models.JSONField(
        default=list, blank=True,
        help_text="Template component parameters as JSON (list of component dicts)",
    )
    tag_filter = models.CharField(
        max_length=255, blank=True, default="",
        help_text="Only send to contacts with this tag. Empty = all opted-in contacts.",
    )
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="draft")
    total = models.PositiveIntegerField(default=0)
    sent_count = models.PositiveIntegerField(default=0)
    failed_count = models.PositiveIntegerField(default=0)
    error_log = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.status})"

    def get_recipients(self) -> list[str]:
        """Return phone numbers matching the tag filter."""
        qs = BroadcastContact.objects.filter(opted_in=True)
        if self.tag_filter:
            # Simple contains check on the tags field
            qs = qs.filter(tags__icontains=self.tag_filter.strip())
        return list(qs.values_list("phone", flat=True))

    def execute(self):
        """Send this broadcast. Called from admin action or management command."""
        from store.whatsapp import wa
        from django.utils import timezone

        phones = self.get_recipients()
        self.total = len(phones)
        self.status = "sending"
        self.save(update_fields=["total", "status"])

        if not phones:
            self.status = "failed"
            self.error_log = "No recipients matched the filter."
            self.save(update_fields=["status", "error_log"])
            return

        result = wa.broadcast(
            template_name=self.template_name,
            phones=phones,
            language=self.template_language,
            components=self.template_params if self.template_params else None,
        )

        self.sent_count = result.sent
        self.failed_count = result.failed
        self.status = "sent" if result.sent > 0 else "failed"
        self.sent_at = timezone.now()

        # Log failures
        failures = [r for r in result.results if not r.success]
        if failures:
            self.error_log = "\n".join(f"{r.phone}: {r.error}" for r in failures[:50])
            if len(failures) > 50:
                self.error_log += f"\n... and {len(failures) - 50} more"

        self.save()


# ---------------------------------------------------------------------------
# Golden Ticket giveaway
# ---------------------------------------------------------------------------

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
        from .golden_ticket import normalise_phone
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


# ---------------------------------------------------------------------------
# Pre-bookings
# ---------------------------------------------------------------------------

class PreBooking(models.Model):
    """One shirt someone asked us to hold. It counts once the booking fee is paid."""
    # No 0/O or 1/I/L: people read this out over the phone.
    ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
    REFUND_DUE, REFUND_SENT = "due", "sent"
    REFUND_CHOICES = [(REFUND_DUE, "Refund due"), (REFUND_SENT, "Refunded")]

    code = models.CharField(max_length=10, unique=True, editable=False)
    # The secret in the customer's own link. Whoever has it can see and pay the booking.
    token = models.CharField(max_length=43, unique=True, null=True, editable=False)
    drop = models.SlugField(max_length=60)
    size = models.CharField(max_length=10)
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=10)
    email = models.EmailField(blank=True, default="")
    fee = models.PositiveIntegerField(help_text="Booking fee in rupees.")
    fee_paid = models.BooleanField(default=False)
    balance = models.PositiveIntegerField(default=0, help_text="Rest of the price in rupees, paid when the shirt is ready.")
    delivery = models.PositiveIntegerField(default=0, help_text="Delivery in rupees, paid together with the balance. 0 for store pickup.")
    balance_open = models.BooleanField(default=False, help_text="The customer can pay the balance now.")
    balance_paid = models.BooleanField(default=False)
    address = models.CharField(max_length=300, blank=True, default="")
    city = models.CharField(max_length=80, blank=True, default="")
    state = models.CharField(max_length=80, blank=True, default="")
    pincode = models.CharField(max_length=6, blank=True, default="")
    payment_reference = models.CharField(max_length=100, blank=True, default="", help_text="Only for money taken by hand: UPI reference, or 'cash'.")
    cancelled = models.BooleanField(default=False, help_text="Frees the place for someone else.")
    # A shirt is kept for this customer until then, while they are paying the fee.
    held_until = models.DateTimeField(null=True, blank=True, editable=False)
    refund = models.CharField(
        max_length=4, choices=REFUND_CHOICES, blank=True, default="", editable=False,
        help_text="Money arrived but there is no shirt for it.",
    )
    refund_amount = models.PositiveIntegerField(null=True, blank=True, help_text="Rupees sent back. Leave empty for the usual amount: everything, or everything but the booking fee if the customer cancelled.")
    courier = models.CharField(max_length=60, blank=True, default="")
    tracking_number = models.CharField(max_length=60, blank=True, default="")
    tracking_url = models.URLField("tracking link", blank=True, default="", help_text="Optional. The courier's page for this parcel.")
    shipped_at = models.DateTimeField(null=True, blank=True, editable=False)
    # Which emails a person sent from the admin and when.
    emailed = models.JSONField(default=dict, blank=True, editable=False)
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField("booked at", auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.code

    @property
    def link(self):
        from django.conf import settings
        return f"{settings.FRONTEND_URL}/booking/{self.token}"

    @property
    def rest(self):
        """What the second payment collects."""
        return self.balance + self.delivery

    @property
    def paid_total(self):
        """What reached us, using Razorpay's amounts where there are any."""
        amounts = {p.kind: p.amount for p in self.payments.all() if p.paid_at}
        return (amounts.get("fee", self.fee) if self.fee_paid else 0) + (amounts.get("balance", self.rest) if self.balance_paid else 0)

    @property
    def refund_total(self):
        if self.refund_amount is not None:
            return self.refund_amount
        # Cancelled with no refund owed means the customer cancelled: the fee is kept.
        return self.paid_total - self.fee if self.cancelled and not self.refund and self.fee_paid else self.paid_total

    @property
    def latest_payment(self):
        return self.payments.filter(paid_at__isnull=False).order_by("-paid_at").values_list("amount", flat=True).first() or self.paid_total

    def save(self, *args, **kwargs):
        import secrets
        if not self.token:
            self.token = secrets.token_urlsafe(32)
        if not self.code:
            while True:
                self.code = "SW-" + "".join(secrets.choice(self.ALPHABET) for _ in range(5))
                if not PreBooking.objects.filter(code=self.code).exists():
                    break
        super().save(*args, **kwargs)


class PreBookingPayment(models.Model):
    """One Razorpay order for a pre-booking: the fee, or the balance."""
    FEE, BALANCE = "fee", "balance"

    booking = models.ForeignKey(PreBooking, on_delete=models.PROTECT, related_name="payments")
    kind = models.CharField(max_length=10, choices=[(FEE, "Booking fee"), (BALANCE, "Balance")])
    amount = models.PositiveIntegerField(help_text="Rupees.")
    order_id = models.CharField("Razorpay order", max_length=40, unique=True)
    payment_id = models.CharField("Razorpay payment", max_length=40, blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.booking.code} {self.get_kind_display()}"
