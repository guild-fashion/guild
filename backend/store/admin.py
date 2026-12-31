from urllib.parse import quote

from django import forms
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib import messages
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.shortcuts import redirect, render
from django.urls import path
from django.utils import timezone
from django.utils.html import format_html
from .booking_email import send_booking_emails, send_contact_reply
from .prebooking import no_room
from .models import (
    User, Product, Category, MatchingOutfit, Order, OrderItem, Transaction,
    BroadcastContact, Broadcast, ContactQuery, GoldenTicket, PreBooking, PreBookingPayment,
)


class CustomUserAdmin(UserAdmin):
    list_display = ('username', 'email', 'role', 'is_staff')
    fieldsets = UserAdmin.fieldsets + (
        (None, {'fields': ('role',)}),
    )


class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price', 'stock')
    list_filter = ('category',)
    search_fields = ('name',)


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'status', 'total_price', 'created_at')
    list_filter = ('status',)
    inlines = [OrderItemInline]


# ---------------------------------------------------------------------------
# WhatsApp Broadcast Admin
# ---------------------------------------------------------------------------

@admin.register(BroadcastContact)
class BroadcastContactAdmin(admin.ModelAdmin):
    list_display = ('phone', 'name', 'opted_in', 'tags', 'created_at')
    list_filter = ('opted_in',)
    search_fields = ('phone', 'name', 'tags')
    list_editable = ('opted_in',)
    actions = ['opt_in_selected', 'opt_out_selected']

    @admin.action(description="Opt-in selected contacts")
    def opt_in_selected(self, request, queryset):
        count = queryset.update(opted_in=True)
        self.message_user(request, f"{count} contacts opted in.", messages.SUCCESS)

    @admin.action(description="Opt-out selected contacts")
    def opt_out_selected(self, request, queryset):
        count = queryset.update(opted_in=False)
        self.message_user(request, f"{count} contacts opted out.", messages.WARNING)


@admin.register(Broadcast)
class BroadcastAdmin(admin.ModelAdmin):
    list_display = ('name', 'template_name', 'tag_filter', 'status', 'total', 'sent_count', 'failed_count', 'sent_at')
    list_filter = ('status',)
    search_fields = ('name', 'template_name')
    readonly_fields = ('status', 'total', 'sent_count', 'failed_count', 'error_log', 'sent_at')
    actions = ['send_broadcast']

    @admin.action(description="Send selected broadcasts (draft only)")
    def send_broadcast(self, request, queryset):
        from store.whatsapp import wa

        if not wa.configured:
            self.message_user(
                request,
                "WhatsApp API is not configured. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in env vars.",
                messages.ERROR,
            )
            return

        for bc in queryset.filter(status="draft"):
            bc.created_by = request.user
            bc.save(update_fields=["created_by"])
            bc.execute()
            self.message_user(
                request,
                f"'{bc.name}': {bc.sent_count} sent, {bc.failed_count} failed out of {bc.total}.",
                messages.SUCCESS if bc.sent_count > 0 else messages.WARNING,
            )


# ---------------------------------------------------------------------------
# Golden Ticket: who holds which number
# ---------------------------------------------------------------------------

@admin.register(GoldenTicket)
class GoldenTicketAdmin(admin.ModelAdmin):
    change_list_template = 'admin/golden_ticket_list.html'
    list_display = ('number', 'name', 'phone', 'claimed_at')
    list_filter = (('claimed_at', admin.EmptyFieldListFilter),)
    search_fields = ('=number', 'name', 'phone')
    fields = ('number', 'name', 'phone', 'claimed_at')
    readonly_fields = ('number', 'claimed_at')
    list_per_page = 200

    def has_delete_permission(self, request, obj=None):
        return False  # a number, once given, stays given

    def get_urls(self):
        return [
            path('upload/', self.admin_site.admin_view(self.upload), name='store_goldenticket_upload'),
        ] + super().get_urls()

    def upload(self, request):
        from .golden_ticket import import_customers

        if not self.has_add_permission(request):
            raise PermissionDenied
        if request.method == 'POST':
            file = request.FILES.get('file')
            try:
                if file is None or file.size > 1_000_000:
                    raise ValueError('Choose a CSV file smaller than 1 MB.')
                result = import_customers(file.read().decode('utf-8-sig'))
            except UnicodeDecodeError:
                self.message_user(request, 'That is not a CSV file. Nothing was added.', messages.ERROR)
            except ValueError as error:
                self.message_user(request, f'{error} Nothing was added.', messages.ERROR)
            else:
                self.message_user(
                    request,
                    f"{result['added']} customers added, {result['already']} were already on the list.",
                    messages.SUCCESS,
                )
                if result['bad_rows']:
                    rows = ', '.join(map(str, result['bad_rows']))
                    self.message_user(
                        request, f'No usable mobile number in row {rows}. Add those by hand.', messages.WARNING,
                    )
                return redirect('admin:store_goldenticket_changelist')
        return render(request, 'admin/golden_ticket_upload.html', {
            **self.admin_site.each_context(request),
            'title': 'Upload Golden Ticket customers',
            'opts': self.model._meta,
        })


# ---------------------------------------------------------------------------
# Pre-bookings. Razorpay marks these paid by itself; the actions are for the rest.
# ---------------------------------------------------------------------------

NO_ROOM = {
    'sold_out': 'Every shirt is taken.',
    'size_sold_out': 'This size is sold out.',
    'all_held': 'Every shirt left is being paid for right now. Try again in 20 minutes.',
}


class PreBookingForm(forms.ModelForm):
    """Bringing back a cancelled booking, or changing its size, must not go over the limit."""

    def clean(self):
        data = super().clean()
        if self.instance.pk and {'size', 'cancelled'} & set(self.changed_data) and not data.get('cancelled'):
            now = PreBooking.objects.select_for_update().get(pk=self.instance.pk)
            if now.fee_paid and not now.refund:
                problem = no_room(data.get('size'), but=now.pk)
                if problem:
                    raise forms.ValidationError(NO_ROOM[problem])
        back = data.get('refund_amount')
        if back is not None and not 1 <= back <= self.instance.paid_total:
            self.add_error('refund_amount', f'They paid ₹{self.instance.paid_total:,}. Enter 1 up to that, or leave it empty.')
        return data


def confirm_email(model_admin, request, title, action, going, skipped):
    """The page between choosing an action and customers being emailed."""
    return render(request, 'admin/confirm_email.html', {
        **model_admin.admin_site.each_context(request),
        'title': title, 'opts': model_admin.model._meta, 'action': action, 'going': going, 'skipped': skipped,
    })


def why_not(booking, kind) -> str:
    """Why this booking cannot get this email, or ''."""
    if kind in booking.emailed:
        return 'already emailed'
    if kind == 'shipped':
        if booking.cancelled or booking.refund:
            return 'cancelled or refunded'
        if not booking.balance_paid:
            return 'not paid in full'
        return '' if booking.courier and booking.tracking_number else 'open it and add the courier and tracking number first'
    if not booking.fee_paid:
        return 'they never paid'
    if kind in ('cancelled', 'cancelled_by_guild'):
        if booking.refund:
            return 'already marked for refund'
        return 'already shipped' if booking.shipped_at and kind == 'cancelled' else ''
    if not (booking.refund or booking.cancelled):
        return 'not cancelled'
    return '' if booking.refund_total else 'the customer cancelled, so the booking fee is kept. To send some back anyway, set "Refund amount" on the booking'


class PreBookingPaymentInline(admin.TabularInline):
    model = PreBookingPayment
    extra = 0
    can_delete = False
    readonly_fields = ('kind', 'amount', 'order_id', 'payment_id', 'paid_at', 'created_at')

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(PreBooking)
class PreBookingAdmin(admin.ModelAdmin):
    # Nothing here is editable in the list: saving an old page would undo a
    # payment that arrived after the page was opened.
    form = PreBookingForm
    list_display = ('code', 'refund_flag', 'name', 'whatsapp', 'size', 'fee_paid', 'balance_open', 'balance_paid', 'send_link', 'shipped_at', 'cancelled', 'created_at')
    list_filter = ('refund', 'fee_paid', 'balance_open', 'balance_paid', 'size', 'cancelled')
    search_fields = ('code', 'name', 'phone', 'email', 'payment_reference', 'payments__payment_id', 'payments__order_id')
    readonly_fields = ('code', 'link', 'refund_flag', 'fee_paid', 'balance_open', 'balance_paid', 'shipped_at', 'emails_sent', 'created_at')
    ordering = ('-fee_paid', '-created_at')
    inlines = [PreBookingPaymentInline]
    actions = ('open_balance', 'mark_fee_paid', 'mark_balance_paid', 'ship', 'cancel', 'cancel_by_guild', 'mark_refunded')
    list_per_page = 200

    def changelist_view(self, request, extra_context=None):
        due = PreBooking.objects.filter(refund=PreBooking.REFUND_DUE).count()
        if due and request.method == 'GET':
            self.message_user(
                request,
                f'{due} waiting for a refund. Filter by "Refund due", send the money back in Razorpay, then use the "Refund sent" action.',
                messages.ERROR,
            )
        return super().changelist_view(request, extra_context)

    def save_model(self, request, obj, form, change):
        # Only what was edited, so a payment that lands meanwhile is not undone.
        if change:
            # A corrected detail may be emailed again.
            stale = {'courier': 'shipped', 'tracking_number': 'shipped', 'tracking_url': 'shipped', 'cancelled': 'cancelled', 'refund_amount': 'refunded'}
            again = {stale[f] for f in form.changed_data if f in stale}
            if 'cancelled' in again:
                again.add('cancelled_by_guild')
            obj.emailed = {k: v for k, v in PreBooking.objects.select_for_update().get(pk=obj.pk).emailed.items() if k not in again}
            obj.save(update_fields=[*form.changed_data, 'emailed'])
        else:
            super().save_model(request, obj, form, change)

    @admin.display(description='Refund', ordering='refund')
    def refund_flag(self, obj):
        if obj.refund == PreBooking.REFUND_DUE:
            return format_html('<strong style="background:#ba2121;color:#fff;padding:3px 7px;white-space:nowrap">{}</strong>', 'REFUND DUE')
        return obj.get_refund_display() or '-'

    @admin.display(description='Emails sent')
    def emails_sent(self, obj):
        return ', '.join(obj.emailed) or '-'

    @admin.display(description='WhatsApp', ordering='phone')
    def whatsapp(self, obj):
        return format_html('<a href="https://wa.me/91{0}" target="_blank" rel="noopener">{0}</a>', obj.phone)

    @admin.display(description='Balance link')
    def send_link(self, obj):
        if not obj.balance_open or obj.balance_paid or obj.cancelled or obj.refund:
            return '-'
        included = f' (₹{obj.delivery:,} delivery included)' if obj.delivery else ''
        text = (
            f"Hi {obj.name}, your Sinful White shirt (size {obj.size}, booking {obj.code}) is ready. "
            f"Pay the remaining ₹{obj.rest:,}{included} and add your delivery address here: {obj.link}"
        )
        return format_html('<a href="https://wa.me/91{}?text={}" target="_blank" rel="noopener">Send on WhatsApp</a>', obj.phone, quote(text))

    @admin.action(description='Shirt is ready: open the balance payment and email the link')
    def open_balance(self, request, queryset):
        ready = list(queryset.filter(fee_paid=True, balance_paid=False, cancelled=False, refund=''))
        PreBooking.objects.filter(pk__in=[b.pk for b in ready]).update(balance_open=True)
        sent = len(send_booking_emails(ready, 'balance_due'))
        self.message_user(request, f'{len(ready)} opened, {sent} emailed. Use "Send on WhatsApp" for the rest.')
        skipped = queryset.count() - len(ready)
        if skipped:
            self.message_user(request, f'{skipped} skipped: booking fee not paid, already fully paid, cancelled or refunded.', messages.WARNING)

    @admin.action(description='Booking fee received by hand (cash or UPI)')
    def mark_fee_paid(self, request, queryset):
        marked, refused = 0, []
        for pk in queryset.filter(fee_paid=False, cancelled=False).values_list('pk', flat=True):
            with transaction.atomic():
                booking = PreBooking.objects.select_for_update().get(pk=pk)
                if booking.fee_paid or booking.cancelled:
                    continue
                problem = no_room(booking.size, but=pk)
                if problem:
                    refused.append(f'{booking.code}: {NO_ROOM[problem]}')
                    continue
                booking.fee_paid = True
                booking.save(update_fields=['fee_paid'])
                marked += 1
        self.message_user(request, f'{marked} marked. Add the reference on each booking.')
        if refused:
            self.message_user(request, f'Not marked, so give the money back. {" ".join(refused)}', messages.ERROR)

    def announce(self, request, queryset, kind, action, title, detail):
        """Ask first, then record what was done and email each customer once."""
        if 'confirm' not in request.POST:
            going, skipped = [], []
            for booking in queryset.prefetch_related('payments'):
                reason = why_not(booking, kind)
                (skipped if reason else going).append((booking, reason or f'{detail(booking)}. {booking.email or "No email address, so tell them yourself"}'))
            return confirm_email(self, request, title, action, going, skipped)
        done, no_email = [], []
        for pk in queryset.values_list('pk', flat=True):
            with transaction.atomic():
                booking = PreBooking.objects.select_for_update().get(pk=pk)
                if why_not(booking, kind):
                    continue
                if kind == 'shipped':
                    booking.shipped_at = booking.shipped_at or timezone.now()
                elif kind == 'cancelled':
                    booking.cancelled = True
                elif kind == 'cancelled_by_guild':
                    booking.cancelled, booking.refund, booking.refund_amount = True, PreBooking.REFUND_DUE, None
                else:
                    booking.refund_amount, booking.refund = booking.refund_total, PreBooking.REFUND_SENT
                # Claimed before sending, so a double click cannot email twice.
                if booking.email:
                    booking.emailed[kind] = timezone.now().isoformat()
                booking.save(update_fields=['shipped_at', 'cancelled', 'refund', 'refund_amount', 'emailed'])
            (done if booking.email else no_email).append(booking)
        sent = {b.pk for b in send_booking_emails(done, kind)}
        failed = [b for b in done if b.pk not in sent]
        for booking in failed:
            with transaction.atomic():
                now = PreBooking.objects.select_for_update().get(pk=booking.pk)
                now.emailed.pop(kind, None)
                now.save(update_fields=['emailed'])
        self.message_user(request, f'{len(done) + len(no_email)} marked, {len(sent)} emailed.')
        if failed:
            self.message_user(request, f'Marked, but the email failed. Use the action again to retry: {", ".join(b.code for b in failed)}', messages.ERROR)
        if no_email:
            self.message_user(request, f'No email address, so tell them yourself: {", ".join(b.code for b in no_email)}', messages.WARNING)

    @admin.action(description='Shipped: email the tracking number', permissions=['change'])
    def ship(self, request, queryset):
        return self.announce(request, queryset, 'shipped', 'ship', 'Email these customers that their shirt has shipped?',
                             lambda b: f'{b.courier}, {b.tracking_number}')

    @admin.action(description='Customer cancelled: keep the booking fee and email them', permissions=['change'])
    def cancel(self, request, queryset):
        return self.announce(request, queryset, 'cancelled', 'cancel', 'Did these customers cancel? Free the shirts and email them?',
                             lambda b: f'Paid ₹{b.paid_total:,}. The email says the ₹{b.fee:,} booking fee is not refunded' + (f' and promises the other ₹{b.paid_total - b.fee:,} back. Refund that in Razorpay, then use "Refund sent"' if b.balance_paid else ''))

    @admin.action(description='Guild cancels (oversold or cannot deliver): refund them and email them', permissions=['change'])
    def cancel_by_guild(self, request, queryset):
        return self.announce(request, queryset, 'cancelled_by_guild', 'cancel_by_guild', 'Is Guild cancelling these? This cannot be undone here.',
                             lambda b: f'The email promises ₹{b.paid_total:,} back. Then refund it in Razorpay and use "Refund sent"')

    @admin.action(description='Refund sent: email the customer (after you refund it in Razorpay)', permissions=['change'])
    def mark_refunded(self, request, queryset):
        return self.announce(request, queryset, 'refunded', 'mark_refunded', 'Have you sent this money back? Email these customers?',
                             lambda b: f'The email says ₹{b.refund_total:,} was sent back. If that is wrong, set "Refund amount" on the booking first')

    @admin.action(description='Balance received by hand (cash or UPI)')
    def mark_balance_paid(self, request, queryset):
        self.message_user(request, f'{queryset.filter(fee_paid=True, balance_paid=False, refund="").update(balance_paid=True)} marked. Add the reference on each booking.')


# ---------------------------------------------------------------------------
# Messages from the contact form
# ---------------------------------------------------------------------------

@admin.register(ContactQuery)
class ContactQueryAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'phone', 'message', 'replied_at', 'is_resolved', 'created_at')
    list_filter = ('is_resolved',)
    search_fields = ('name', 'email', 'phone', 'query')
    fields = ('name', 'email', 'phone', 'query', 'created_at', 'reply', 'replied_at', 'is_resolved')
    readonly_fields = ('name', 'email', 'phone', 'query', 'created_at', 'replied_at')
    ordering = ('is_resolved', '-created_at')
    actions = ('send_reply',)

    def has_add_permission(self, request):
        return False

    @admin.display(description='Message')
    def message(self, obj):
        return obj.query[:80]

    def save_model(self, request, obj, form, change):
        if 'reply' in form.changed_data:
            obj.replied_at = None  # a new reply may be sent
        super().save_model(request, obj, form, change)

    @admin.action(description='Email the reply', permissions=['change'])
    def send_reply(self, request, queryset):
        def reason(query):
            return 'already emailed' if query.replied_at else '' if query.reply.strip() else 'open it and write the reply first'

        if 'confirm' not in request.POST:
            going = [(q, f'{q.email}: {q.reply}') for q in queryset if not reason(q)]
            skipped = [(q, reason(q)) for q in queryset if reason(q)]
            return confirm_email(self, request, 'Email these replies?', 'send_reply', going, skipped)
        sent = failed = 0
        for query in queryset:
            # Claimed before sending, so a double click cannot email twice.
            if reason(query) or not ContactQuery.objects.filter(pk=query.pk, replied_at=None).update(replied_at=timezone.now()):
                continue
            if send_contact_reply(query):
                ContactQuery.objects.filter(pk=query.pk).update(is_resolved=True)
                sent += 1
            else:
                ContactQuery.objects.filter(pk=query.pk).update(replied_at=None)
                failed += 1
        self.message_user(request, f'{sent} replies emailed.')
        if failed:
            self.message_user(request, f'{failed} failed. Use the action again to retry.', messages.ERROR)


admin.site.register(User, CustomUserAdmin)
admin.site.register(Product, ProductAdmin)
admin.site.register(Category)
admin.site.register(MatchingOutfit)
admin.site.register(Order, OrderAdmin)
admin.site.register(Transaction)
