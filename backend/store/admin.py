from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib import messages
from .models import (
    User, Product, Category, MatchingOutfit, Order, OrderItem, Transaction,
    BroadcastContact, Broadcast,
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


admin.site.register(User, CustomUserAdmin)
admin.site.register(Product, ProductAdmin)
admin.site.register(Category)
admin.site.register(MatchingOutfit)
admin.site.register(Order, OrderAdmin)
admin.site.register(Transaction)
