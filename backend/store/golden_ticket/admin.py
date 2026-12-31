from django.contrib import admin, messages
from django.core.exceptions import PermissionDenied
from django.shortcuts import redirect, render
from django.urls import path

from .importer import import_customers
from .models import GoldenTicket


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
