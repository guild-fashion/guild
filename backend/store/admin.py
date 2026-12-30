from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib import messages
from django.core.exceptions import PermissionDenied
from django.shortcuts import redirect, render
from django.urls import path
from .models import (
    User, Product, Category, MatchingOutfit, Order, OrderItem, Transaction,
    BroadcastContact, Broadcast, GoldenTicket,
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


admin.site.register(User, CustomUserAdmin)
admin.site.register(Product, ProductAdmin)
admin.site.register(Category)
admin.site.register(MatchingOutfit)
admin.site.register(Order, OrderAdmin)
admin.site.register(Transaction)
